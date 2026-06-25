<?php
// 1. Dynamic Origin Matching (Fixes CORS and Credential errors)
if (isset($_SERVER['HTTP_ORIGIN'])) {
    header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
} else {
    header("Access-Control-Allow-Origin: *");
}
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header('Content-Type: application/json');

// Handle browser preflight requests instantly
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

// 2. Session Initialization
ini_set('session.cookie_httponly', 1);
ini_set('session.cookie_samesite', 'None');
ini_set('session.cookie_secure', 1);        
session_start();

// Database Configuration
$host = 'sql208.infinityfree.com';
$dbname = 'if0_41376486_cryptotrade';
$user = 'if0_41376486';
$pass = 'mJ956mDPPjKw';
$ADMIN_PASSWORD = '159159';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Auto-create users table if it doesn't exist (ADDED 'history' COLUMN)
    $pdo->exec("CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255),
        mobile VARCHAR(20) UNIQUE,
        password VARCHAR(255),
        join_date VARCHAR(100),
        portfolio LONGTEXT,
        history LONGTEXT
    )");

    // Auto-create global settings table if it doesn't exist
    $pdo->exec("CREATE TABLE IF NOT EXISTS global_data (
        state_key VARCHAR(50) PRIMARY KEY,
        state_value LONGTEXT
    )");

} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => "Database Connection Failed: " . $e->getMessage()]);
    exit;
}

// Read incoming JSON body data safely
$input = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $_GET['action'] ?? $input['action'] ?? '';

// --- ROUTING HANDLERS ---

// 1. User Authentication (Login & Automatic Registration)
if ($action === 'auth' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = $input['name'] ?? '';
    $mobile = $input['mobile'] ?? '';
    $password = $input['password'] ?? '';

    if (empty($name) || empty($mobile) || empty($password)) {
        http_response_code(400);
        echo json_encode(['error' => 'All fields are required.']);
        exit;
    }

    $stmt = $pdo->prepare("SELECT * FROM users WHERE mobile = ?");
    $stmt->execute([$mobile]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        if ($user['password'] === $password) {
            echo json_encode([
                'message' => 'Login successful', 
                'user' => [
                    'name' => $user['name'], 
                    'mobile' => $user['mobile'],
                    'portfolio' => json_decode($user['portfolio'] ?? '{"USDT":0,"Invested":0}', true),
                    'history' => json_decode($user['history'] ?? '[]', true)
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode(['error' => 'Incorrect password for this mobile number.']);
        }
    } else {
        $join_date = date('Y-m-d H:i:s');
        $default_portfolio = json_encode(['USDT' => 0, 'Invested' => 0]);
        $default_history = json_encode([]);
        
        $stmt = $pdo->prepare("INSERT INTO users (name, mobile, password, join_date, portfolio, history) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$name, $mobile, $password, $join_date, $default_portfolio, $default_history]);
        
        echo json_encode([
            'message' => 'Registration successful', 
            'user' => [
                'name' => $name, 
                'mobile' => $mobile,
                'portfolio' => ['USDT' => 0, 'Invested' => 0],
                'history' => []
            ]
        ]);
    }
    exit;
}

// 2. Admin Login
elseif ($action === 'admin_auth' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($input['password']) && $input['password'] === $ADMIN_PASSWORD) {
        $_SESSION['is_admin'] = true;
        echo json_encode(['success' => true, 'message' => 'Admin authenticated']);
    } else {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid admin password.']);
    }
    exit;
}

// 3. Admin Dashboard Data Fetching
elseif ($action === 'get_admin_data') {
    $provided_pass = $_GET['password'] ?? $input['password'] ?? '';
    if ((!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] !== true) && $provided_pass !== $ADMIN_PASSWORD) {
        http_response_code(403);
        echo json_encode(['error' => 'Unauthorized Admin Access.']);
        exit;
    }
    
    try {
        $stmt = $pdo->query("SELECT name, mobile, join_date, portfolio FROM users ORDER BY id DESC");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $stmt = $pdo->query("SELECT state_key, state_value FROM global_data WHERE state_key IN ('pendingDeposits', 'pendingWithdrawals')");
        $global_results = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

        echo json_encode([
            'users' => $users,
            'pendingDeposits' => json_decode($global_results['pendingDeposits'] ?? '[]'),
            'pendingWithdrawals' => json_decode($global_results['pendingWithdrawals'] ?? '[]')
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// 4. Get User Data (Fetches balance on load)
elseif ($action === 'get_user_data' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $mobile = $_GET['mobile'] ?? '';
    $stmt = $pdo->prepare("SELECT portfolio, history FROM users WHERE mobile = ?");
    $stmt->execute([$mobile]);
    $data = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($data) {
        echo json_encode($data);
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'User not found']);
    }
    exit;
}

// 5. Sync User Data (Saves user balance after trades)
elseif ($action === 'sync_user' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $mobile = $input['mobile'] ?? '';
    $portfolio = $input['portfolio'] ?? '{}';
    $history = $input['history'] ?? '[]';
    
    if ($mobile) {
        $stmt = $pdo->prepare("UPDATE users SET portfolio = ?, history = ? WHERE mobile = ?");
        $stmt->execute([$portfolio, $history, $mobile]);
        echo json_encode(['success' => true]);
    }
    exit;
}

// 6. Sync Global Data (Saves Pending Deposits, Withdrawals, and QR codes)
elseif ($action === 'sync_global' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    // Note: We use REPLACE INTO to create or update the global rows
    $deposits = json_encode($input['pendingDeposits'] ?? []);
    $withdrawals = json_encode($input['pendingWithdrawals'] ?? []);
    $qr = $input['globalQRCode'] ?? '';

    $stmt = $pdo->prepare("REPLACE INTO global_data (state_key, state_value) VALUES (?, ?)");
    if (array_key_exists('pendingDeposits', $input)) $stmt->execute(['pendingDeposits', $deposits]);
    if (array_key_exists('pendingWithdrawals', $input)) $stmt->execute(['pendingWithdrawals', $withdrawals]);
    if ($qr !== '') $stmt->execute(['globalQRCode', $qr]);
    
    echo json_encode(['success' => true]);
    exit;
}

// 7. Get Global Settings (Loads QR code)
elseif ($action === 'get_global_settings' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->query("SELECT state_value FROM global_data WHERE state_key = 'globalQRCode'");
    $qr = $stmt->fetchColumn();
    echo json_encode(['globalQRCode' => $qr ?: '']);
    exit;
}

// Default response if no valid actions match
http_response_code(404);
echo json_encode(['error' => 'Action not found']);
exit;