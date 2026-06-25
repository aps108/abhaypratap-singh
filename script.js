document.addEventListener('DOMContentLoaded', () => {

const CONFIG = {
    API_BASE_URL: 'api.php', 
    INR_PER_USDT: 85.00,
    LOCAL_STORAGE_KEYS: {
        AUTH: 'cryptoUserAuth',
        PENDING_DEPOSITS: 'pendingDeposits',
        PENDING_WITHDRAWALS: 'pendingWithdrawals',
    }
};

const chartContainer = document.getElementById('chart-container');
const symbolSelect = document.getElementById('symbol-select');
const intervalSelect = document.getElementById('interval-select');

const orderPriceInput = document.getElementById('order-price');
const orderAmountInput = document.getElementById('order-amount');
const balanceUsdtLabel = document.getElementById('balance-usdt');
const balanceInvestLabel = document.getElementById('balance-invest');
const cryptoHoldingLabel = document.getElementById('crypto-holding');
const btnBuy = document.getElementById('btn-buy');
const btnSell = document.getElementById('btn-sell');
const btnReset = document.getElementById('btn-reset');

const actionBar = document.getElementById('action-bar');
const orderFormContainer = document.getElementById('order-form-container');
const btnTriggerBuy = document.getElementById('btn-trigger-buy');
const btnTriggerSell = document.getElementById('btn-trigger-sell');
const btnCloseOrder = document.getElementById('btn-close-order');

const authModal = document.getElementById('auth-modal');
const btnLogin = document.getElementById('btn-login');
const btnConnectWallet = document.getElementById('btn-connect-wallet');
const appLogoutBtn = document.getElementById('btn-logout');
const userInitial = document.getElementById('user-initial');
const inputName = document.getElementById('user-name');
const inputMobile = document.getElementById('user-mobile');
const inputPassword = document.getElementById('user-password');
const displayName = document.getElementById('display-name');
const displayMobile = document.getElementById('display-mobile');
const userInfoDisplay = document.getElementById('user-info-display');

const navDeposit = document.getElementById('nav-deposit');
const depositModal = document.getElementById('deposit-modal');
const btnCloseDeposit = document.getElementById('btn-close-deposit');
const customInvestAmount = document.getElementById('custom-invest-amount');
const customReturnAmount = document.getElementById('custom-return-amount');
const btnPlanStarter = document.getElementById('btn-plan-starter');
const btnPlanPro = document.getElementById('btn-plan-pro');
const btnPlanElite = document.getElementById('btn-plan-elite');
const btnPlanCustom = document.getElementById('btn-plan-custom');

const paymentProofModal = document.getElementById('payment-proof-modal');
const btnClosePayment = document.getElementById('btn-close-payment');
const payAmountDisplay = document.getElementById('pay-amount-display');
const uploadProofFile = document.getElementById('upload-proof-file');
const btnSubmitProof = document.getElementById('btn-submit-proof');
let pendingDepositReturn = 0; 
let pendingInvestAmount = 0; 

const navHistory = document.getElementById('nav-history');
const historyModal = document.getElementById('history-modal');
const btnCloseHistory = document.getElementById('btn-close-history');
const historyList = document.getElementById('history-list');

const navWithdrawal = document.getElementById('nav-withdrawal');
const withdrawalModal = document.getElementById('withdrawal-modal');
const btnCloseWithdrawal = document.getElementById('btn-close-withdrawal');
const withdrawAmountInput = document.getElementById('withdraw-amount');
const withdrawAccountInput = document.getElementById('withdraw-account');
const btnSubmitWithdrawal = document.getElementById('btn-submit-withdrawal');

const taxInfoModal = document.getElementById('tax-info-modal');
const btnCloseTaxInfo = document.getElementById('btn-close-tax-info');
const taxInfoAmount = document.getElementById('tax-info-amount');
const btnProceedTaxPay = document.getElementById('btn-proceed-tax-pay');
const taxPaymentModal = document.getElementById('tax-payment-modal');
const btnCloseTaxPayment = document.getElementById('btn-close-tax-payment');
const taxPayAmountDisplay = document.getElementById('tax-pay-amount-display');
const uploadTaxProofFile = document.getElementById('upload-tax-proof-file');
const btnSubmitTaxProof = document.getElementById('btn-submit-tax-proof');

const logoAdminTrigger = document.getElementById('logo-admin-trigger');
const adminAuthModal = document.getElementById('admin-auth-modal');
const btnCloseAdminAuth = document.getElementById('btn-close-admin-auth');
const adminPasswordInput = document.getElementById('admin-password');
const btnAdminLogin = document.getElementById('btn-admin-login');
const adminPanelModal = document.getElementById('admin-panel-modal');
const btnCloseAdminPanel = document.getElementById('btn-close-admin-panel');
const adminPendingList = document.getElementById('admin-pending-list');
const adminWithdrawalList = document.getElementById('admin-withdrawal-list');
const adminSearchMobile = document.getElementById('admin-search-mobile');
const btnAdminSearch = document.getElementById('btn-admin-search');
const btnAdminClearSearch = document.getElementById('btn-admin-clear-search');
const adminUsersList = document.getElementById('admin-users-list');
let currentAdminToken = ''; 

let userAuth = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.AUTH));
let uiAnimationInterval = null; 
let pendingWithdrawalData = null; 

function loadGlobalQR() {
    const savedQR = localStorage.getItem('globalQRCode');
    const imgEls = [
        document.getElementById('qr-code-deposit-img'), 
        document.getElementById('qr-code-tax-img'), 
        document.getElementById('admin-qr-preview')
    ];
    const textEls = [
        document.getElementById('qr-code-deposit-text'), 
        document.getElementById('qr-code-tax-text'), 
        document.getElementById('admin-qr-preview-text')
    ];

    imgEls.forEach((img, index) => {
        if (img) {
            if (savedQR) {
                img.src = savedQR; img.style.display = 'block';
                if (textEls[index]) textEls[index].style.display = 'none';
            } else {
                img.src = ''; img.style.display = 'none';
                if (textEls[index]) textEls[index].style.display = 'block';
            }
        }
    });
}
loadGlobalQR(); 

async function fetchGlobalSettings() {
    try {
        const res = await fetch(`${CONFIG.API_BASE_URL}?action=get_global_settings`, { credentials: 'same-origin' });
        const data = await res.json();
        if (data.globalQRCode !== undefined) {
            localStorage.setItem('globalQRCode', data.globalQRCode);
            loadGlobalQR();
        }
    } catch (e) { console.error('Failed to load global QR:', e); }
}
fetchGlobalSettings();

function getPortfolioKey(mobile) {
    return `portfolio_${mobile || (userAuth ? userAuth.mobile : null)}`;
}

function getHistoryKey(mobile) {
    return `history_${mobile || (userAuth ? userAuth.mobile : null)}`;
}

function showUserInfo(name, mobile) {
    displayName.innerText = name;
    displayMobile.innerText = mobile;
    userInfoDisplay.style.display = 'block';

    userInitial.innerText = name.charAt(0).toUpperCase();
    appLogoutBtn.style.display = 'flex';

    if (portfolio && portfolio.animation && !uiAnimationInterval) {
        uiAnimationInterval = setInterval(() => updatePortfolioUI(symbolSelect.value), 1000);
    }
}

async function loadUserDataFromServer(mobile) {
    if (!mobile) return;
    try {
        const res = await fetch(`${CONFIG.API_BASE_URL}?action=get_user_data&mobile=${encodeURIComponent(mobile)}`, { credentials: 'same-origin' });
        const data = await res.json();
        if (data && !data.error) {
            if (data.portfolio) {
                localStorage.setItem(getPortfolioKey(mobile), data.portfolio);
                portfolio = { ...defaultPortfolio, ...JSON.parse(data.portfolio) };
            }
            if (data.history) {
                localStorage.setItem(getHistoryKey(mobile), data.history);
                transactionHistory = JSON.parse(data.history);
            }
            updatePortfolioUI(symbolSelect.value); 
        }
    } catch (e) {
        console.error("Failed to load user data from server:", e);
    }
}

async function fetchUserFullData(mobile) {
    try {
        const res = await fetch(`${CONFIG.API_BASE_URL}?action=get_user_data&mobile=${encodeURIComponent(mobile)}`, { credentials: 'same-origin' });
        const data = await res.json();
        let userPortfolio = { ...defaultPortfolio };
        let userHistory = [];
        if (data && !data.error) {
            if (data.portfolio) userPortfolio = { ...defaultPortfolio, ...JSON.parse(data.portfolio) };
            if (data.history) userHistory = JSON.parse(data.history);
        }
        return { userPortfolio, userHistory };
    } catch (e) {
        console.error("Failed to fetch user data:", e);
        return null;
    }
}

let transactionHistory = [];

const defaultPortfolio = { USDT: 0.00, Invested: 0.00, BTC: 0.00, ETH: 0.00, SOL: 0.00 };
let portfolio = { ...defaultPortfolio };

if (!userAuth) { 
    authModal.style.display = 'flex';
} else { 
    transactionHistory = JSON.parse(localStorage.getItem(getHistoryKey())) || [];
    let savedPortfolio = JSON.parse(localStorage.getItem(getPortfolioKey()));
    portfolio = { ...defaultPortfolio, ...(savedPortfolio || {}) };

    authModal.style.display = 'none';
    showUserInfo(userAuth.name, userAuth.mobile);
    
    loadUserDataFromServer(userAuth.mobile);
}

function syncUserData(mobile) {
    if (!mobile) return;
    const portKey = getPortfolioKey(mobile);
    const histKey = getHistoryKey(mobile); fetch(`${CONFIG.API_BASE_URL}?action=sync_user`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            mobile: mobile,
            portfolio: localStorage.getItem(portKey) || JSON.stringify(defaultPortfolio),
            history: localStorage.getItem(histKey) || '[]'
        })
    }).catch(e => console.error("Error syncing user data:", e));
}

function syncGlobalData() {
    fetch(`${CONFIG.API_BASE_URL}?action=sync_global${currentAdminToken ? '&admin_pwd=' + encodeURIComponent(currentAdminToken) : ''}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            pendingDeposits: JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS)) || [],
            pendingWithdrawals: JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS)) || [],
            globalQRCode: localStorage.getItem('globalQRCode') || ''
        })
    }).catch(e => console.error("Error syncing global data:", e));
}

btnLogin.addEventListener('click', async () => {
    let name = inputName.value.trim();
    const mobile = inputMobile.value.trim();
    const password = inputPassword.value.trim();

    if (!name || !mobile || !password) {
        alert("Please fill in all fields.");
        return;
    }

    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}?action=auth`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, mobile, password })
        });
        
        const textResponse = await response.text();
        let data;
        
        try {
            data = JSON.parse(textResponse);
        } catch (parseErr) {
            console.error("Raw server response:", textResponse);
            return alert("Server Error: Expected JSON but got error. Please check your configuration mapping inside api.php.");
        }

        if (data.error) {
            return alert("Login Error: " + data.error);
        }
        
        if (data.user) {
            if (data.user.name) name = data.user.name;
            if (data.user.portfolio) {
                const portfolioStr = typeof data.user.portfolio === 'string' ? data.user.portfolio : JSON.stringify(data.user.portfolio);
                localStorage.setItem(getPortfolioKey(mobile), portfolioStr);
            }
            if (data.user.history) {
                const historyStr = typeof data.user.history === 'string' ? data.user.history : JSON.stringify(data.user.history);
                localStorage.setItem(getHistoryKey(mobile), historyStr);
            }
        }
    } catch (err) {
        console.error("Login fetch error:", err);
        return alert("Connection Error: Could not reach database environment.");
    }

    userAuth = { name, mobile };
    localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.AUTH, JSON.stringify(userAuth));
    
    transactionHistory = JSON.parse(localStorage.getItem(getHistoryKey(mobile))) || [];
    let savedPortfolio = JSON.parse(localStorage.getItem(getPortfolioKey(mobile)));
    portfolio = { ...defaultPortfolio, ...(savedPortfolio || {}) };

    authModal.style.display = 'none';
    showUserInfo(name, mobile);
    updatePortfolioUI(symbolSelect.value); 
});

appLogoutBtn.addEventListener('click', () => {
    if(confirm("Are you sure you want to log out?")) {
        localStorage.removeItem(CONFIG.LOCAL_STORAGE_KEYS.AUTH);
        
        if (uiAnimationInterval) {
            clearInterval(uiAnimationInterval);
            uiAnimationInterval = null;
        }

        inputName.value = '';
        inputMobile.value = '';
        inputPassword.value = '';

        appLogoutBtn.style.display = 'none';
        userInfoDisplay.style.display = 'none';
        
        portfolio = { ...defaultPortfolio };
        updatePortfolioUI(symbolSelect.value);
        
        authModal.style.display = 'flex';
    }
});

btnConnectWallet.addEventListener('click', () => {
    alert("Wallet connection integration coming soon!");
});

navDeposit.addEventListener('click', (e) => {
    e.preventDefault();
    depositModal.style.display = 'flex';
});

btnCloseDeposit.addEventListener('click', () => {
    depositModal.style.display = 'none';
});

customInvestAmount.addEventListener('input', (e) => {
    const amount = Math.max(0, parseFloat(e.target.value) || 0); 
    const returnVal = amount * 15;
    customReturnAmount.innerText = `₹${returnVal.toLocaleString('en-IN')}`;
});

function addTransaction(mobile, type, amount, status = 'Completed') {
    if (!mobile) return; 

    const key = getHistoryKey(mobile);
    let userHistory = JSON.parse(localStorage.getItem(key)) || [];
    const date = new Date().toLocaleString();
    userHistory.unshift({ type, amount, status, date });
    localStorage.setItem(key, JSON.stringify(userHistory));

    if (userAuth && userAuth.mobile === mobile) {
        transactionHistory = userHistory;
    }

    syncUserData(mobile);
}

function initiateDeposit(investAmount) {
    pendingInvestAmount = investAmount;
    pendingDepositReturn = investAmount * 15;
    payAmountDisplay.innerText = `₹${investAmount.toLocaleString('en-IN')}`;
    depositModal.style.display = 'none'; 
    paymentProofModal.style.display = 'flex'; 
}

btnPlanStarter.addEventListener('click', () => initiateDeposit(1000));
btnPlanPro.addEventListener('click', () => initiateDeposit(5000));
btnPlanElite.addEventListener('click', () => initiateDeposit(10000));
btnPlanCustom.addEventListener('click', () => {
    const amount = parseFloat(customInvestAmount.value) || 0;
    if(amount < 10000) return alert('Please enter a minimum investment amount of ₹10,000');
    initiateDeposit(amount);
    customInvestAmount.value = ''; 
    customReturnAmount.innerText = '₹0';
});

btnClosePayment.addEventListener('click', () => {
    paymentProofModal.style.display = 'none';
    uploadProofFile.value = ''; 
});

btnSubmitProof.addEventListener('click', () => {
    if (!uploadProofFile.files.length) {
        return alert('Please upload your payment proof screenshot first.');
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const proofImageBase64 = e.target.result;
        let pendingDeposits = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS)) || [];

        const newDeposit = {
            id: Date.now(),
            userName: userAuth.name,
            userMobile: userAuth.mobile,
            investAmount: pendingInvestAmount,
            returnAmount: pendingDepositReturn,
            proofImage: proofImageBase64,
            status: 'Pending',
            date: new Date().toLocaleString()
        };

        pendingDeposits.unshift(newDeposit);
        localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS, JSON.stringify(pendingDeposits));
        syncGlobalData();

        paymentProofModal.style.display = 'none';
        uploadProofFile.value = '';
        alert("Payment proof uploaded. Your deposit is now pending approval from an admin.");
    };
    reader.readAsDataURL(uploadProofFile.files[0]);
});

navHistory.addEventListener('click', (e) => {
    e.preventDefault();
    renderHistory();
    historyModal.style.display = 'flex';
});

btnCloseHistory.addEventListener('click', () => {
    historyModal.style.display = 'none';
});

function renderHistory() {
    historyList.innerHTML = '';
    if (transactionHistory.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: #888; padding: 20px 0;">No transactions found.</p>';
        return;
    }
    transactionHistory.forEach(tx => {
        const color = tx.type === 'Deposit' ? '#26a69a' : '#ef5350';
        historyList.innerHTML += `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 10px; border-bottom: 1px solid #333;">
                <div>
                    <div style="font-weight: bold; color: #fff; font-size: 16px;">${tx.type}</div>
                    <div style="font-size: 12px; color: #888; margin-top: 4px;">${tx.date}</div>
                </div>
                <div style="text-align: right;">
                    <div style="font-weight: bold; font-size: 16px; color: ${color};">${tx.type === 'Deposit' ? '+' : '-'}₹${tx.amount.toLocaleString('en-IN')}</div>
                    <div style="font-size: 12px; margin-top: 4px; color: ${tx.status === 'Completed' ? '#26a69a' : '#f5ca14'};">${tx.status}</div>
                </div>
            </div>
        `;
    });
}

navWithdrawal.addEventListener('click', (e) => {
    e.preventDefault();
    withdrawalModal.style.display = 'flex';
});

btnCloseWithdrawal.addEventListener('click', () => {
    withdrawalModal.style.display = 'none';
});

btnSubmitWithdrawal.addEventListener('click', () => {
    const amount = parseFloat(withdrawAmountInput.value) || 0;
    const account = withdrawAccountInput.value.trim();

    if (amount <= 0) return alert('Please enter a valid withdrawal amount.');
    if (!account) return alert('Please enter your Bank Account or UPI ID.');
    if (amount > portfolio.USDT) return alert('Insufficient INR balance for withdrawal.');

    const taxAmount = portfolio.USDT * 0.30;
    pendingWithdrawalData = { amount, account, taxAmount };

    withdrawalModal.style.display = 'none';
    
    taxInfoAmount.innerText = `₹${taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    taxInfoModal.style.display = 'flex';
});

btnCloseTaxInfo.addEventListener('click', () => taxInfoModal.style.display = 'none');
btnCloseTaxPayment.addEventListener('click', () => {
    taxPaymentModal.style.display = 'none';
    uploadTaxProofFile.value = '';
});

btnProceedTaxPay.addEventListener('click', () => {
    taxInfoModal.style.display = 'none';
    taxPayAmountDisplay.innerText = `₹${pendingWithdrawalData.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    taxPaymentModal.style.display = 'flex';
});

btnSubmitTaxProof.addEventListener('click', () => {
    if (!uploadTaxProofFile.files.length) {
        return alert('Please upload your tax payment screenshot proof first.');
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const proofImageBase64 = e.target.result;
        let pendingWithdrawals = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS)) || [];

        const newWithdrawal = {
            id: Date.now(),
            userName: userAuth.name,
            userMobile: userAuth.mobile,
            withdrawAmount: pendingWithdrawalData.amount,
            account: pendingWithdrawalData.account,
            taxAmount: pendingWithdrawalData.taxAmount,
            proofImage: proofImageBase64,
            status: 'Pending Tax Verification',
            date: new Date().toLocaleString()
        };

        pendingWithdrawals.unshift(newWithdrawal);
        localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS, JSON.stringify(pendingWithdrawals));
        addTransaction(userAuth.mobile, 'Withdrawal', pendingWithdrawalData.amount, 'Pending Tax Check');
        syncGlobalData();

        taxPaymentModal.style.display = 'none';
        uploadTaxProofFile.value = '';
        withdrawAmountInput.value = '';
        withdrawAccountInput.value = '';
        alert("You will get money into your bank account in 5 min!");
    };
    reader.readAsDataURL(uploadTaxProofFile.files[0]);
});

logoAdminTrigger.addEventListener('click', () => {
    adminAuthModal.style.display = 'flex';
    adminPasswordInput.value = ''; 
});

btnCloseAdminAuth.addEventListener('click', () => {
    adminAuthModal.style.display = 'none';
});

btnAdminLogin.addEventListener('click', async () => {
    const pwd = adminPasswordInput.value.trim();
    if (!pwd) return alert("Please enter the admin password.");

    try {
        const dataResponse = await fetch(`${CONFIG.API_BASE_URL}?action=get_admin_data&password=${encodeURIComponent(pwd)}`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await dataResponse.json();

        if (data.error) {
            return alert('Admin Login Failed: ' + data.error);
        }

        currentAdminToken = pwd; 
        adminAuthModal.style.display = 'none';

        localStorage.setItem('allRegisteredUsers', JSON.stringify(data.users || []));
        localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS, JSON.stringify(data.pendingDeposits || []));
        localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS, JSON.stringify(data.pendingWithdrawals || []));

        renderAdminPanel(); 
        adminPanelModal.style.display = 'flex';
    } catch (err) {
        console.error("Failed to fetch admin data:", err);
        alert("Could not fetch admin data from the server.");
    }
});

function renderAdminPanel() {
    const pendingDeposits = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS)) || [];
    const pendingWithdrawals = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS)) || [];
    adminPendingList.innerHTML = '';
    adminWithdrawalList.innerHTML = '';

    if (pendingDeposits.length === 0) {
        adminPendingList.innerHTML = '<p style="text-align: center; color: #888; padding: 40px 0;">No pending deposits found.</p>';
    } else {
        pendingDeposits.forEach(deposit => {
            const depositEl = document.createElement('div');
            depositEl.style = "background: #2a2a35; border-left: 4px solid #26a69a; border-radius: 8px; padding: 15px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;";
            depositEl.innerHTML = `
                <div style="flex: 1; min-width: 150px;">
                    <div style="font-size: 12px; color: #aaa;">User</div>
                    <div style="font-weight: bold; color: #fff; font-size: 16px;">${deposit.userName}</div>
                    <div style="font-size: 14px; color: #888;">${deposit.userMobile}</div>
                    <div style="font-size: 11px; color: #aaa; margin-top: 5px;">${deposit.date}</div>
                </div>
                <div style="flex: 1; min-width: 150px;">
                    <div style="font-size: 12px; color: #aaa;">Amount</div>
                    <div style="font-weight: bold; font-size: 15px;">Invest: ₹${deposit.investAmount.toLocaleString('en-IN')}</div>
                    <div style="color: #26a69a; font-weight: bold; font-size: 15px;">Return: ₹${deposit.returnAmount.toLocaleString('en-IN')}</div>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; gap: 8px;">
                    <span class="btn-view-proof-deposit" data-deposit-id="${deposit.id}" style="color: #42a5f5; cursor: pointer; text-decoration: underline; font-size: 14px; font-weight: bold;">View Payment Proof</span>
                    <div style="display: flex; gap: 5px; justify-content: flex-end;">
                        <button class="btn-buy btn-approve-deposit" data-deposit-id="${deposit.id}" style="padding: 6px 12px; border-radius: 4px; flex: 1;">Approve</button>
                        <button class="btn-sell btn-decline-deposit" data-deposit-id="${deposit.id}" style="padding: 6px 12px; border-radius: 4px; flex: 1;">Decline</button>
                    </div>
                </div>
            `;
            adminPendingList.appendChild(depositEl);
        });
    }

    if (pendingWithdrawals.length === 0) {
        adminWithdrawalList.innerHTML = '<p style="text-align: center; color: #888; padding: 40px 0;">No pending withdrawals found.</p>';
    } else {
        pendingWithdrawals.forEach(req => {
            const reqEl = document.createElement('div');
            reqEl.style = "background: #352a2a; border-left: 4px solid #ef5350; border-radius: 8px; padding: 15px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;";
            reqEl.innerHTML = `
                <div style="flex: 1; min-width: 150px;">
                    <div style="font-size: 12px; color: #aaa;">User</div>
                    <div style="font-weight: bold; color: #fff; font-size: 16px;">${req.userName}</div>
                    <div style="font-size: 14px; color: #888;">${req.userMobile}</div>
                    <div style="font-size: 11px; color: #aaa; margin-top: 5px;">${req.date}</div>
                </div>
                <div style="flex: 1; min-width: 150px;">
                    <div style="font-size: 12px; color: #aaa;">Withdraw & Tax</div>
                    <div style="font-weight: bold; color: #ef5350; font-size: 15px;">Req: ₹${req.withdrawAmount.toLocaleString('en-IN')}</div>
                    <div style="color: #f5ca14; font-weight: bold; font-size: 15px;">Tax: ₹${req.taxAmount.toLocaleString('en-IN')}</div>
                    <div style="font-size: 12px; color: #aaa; margin-top: 4px; word-break: break-all;">Acc: ${req.account}</div>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; gap: 8px;">
                    <span class="btn-view-proof-withdrawal" data-withdraw-id="${req.id}" style="color: #42a5f5; cursor: pointer; text-decoration: underline; font-size: 14px; font-weight: bold;">View Tax Proof</span>
                    <div style="display: flex; gap: 5px; justify-content: flex-end;">
                        <button class="btn-buy btn-approve-withdrawal" data-withdraw-id="${req.id}" style="padding: 6px 12px; border-radius: 4px; flex: 1;">Mark Paid</button>
                        <button class="btn-sell btn-decline-withdrawal" data-withdraw-id="${req.id}" style="padding: 6px 12px; border-radius: 4px; flex: 1;">Decline</button>
                    </div>
                </div>
             `;
            adminWithdrawalList.appendChild(reqEl);
        });
    }
    
    renderUsersList();
}

function renderUsersList(searchQuery = '') {
    const allUsers = JSON.parse(localStorage.getItem('allRegisteredUsers')) || [];
    adminUsersList.innerHTML = '';

    const filteredUsers = allUsers.filter(u => u.mobile.includes(searchQuery));

    if (filteredUsers.length === 0) {
        adminUsersList.innerHTML = '<p style="text-align: center; color: #888; padding: 20px 0;">No users found.</p>';
        return;
    }

    filteredUsers.forEach(user => {
        let userPortfolio = { USDT: 0, Invested: 0 };
        if (user.portfolio) {
            try { userPortfolio = JSON.parse(user.portfolio); } catch(e) {}
        } else {
            const userPortfolioKey = getPortfolioKey(user.mobile);
            userPortfolio = JSON.parse(localStorage.getItem(userPortfolioKey)) || { USDT: 0, Invested: 0 };
        }
        
        const currentRunningBal = userPortfolio.animation ? 
            ((userPortfolio.animation.startBalance !== undefined ? userPortfolio.animation.startBalance : (userPortfolio.USDT || 0)) + userPortfolio.animation.targetIncrease) : 
            (userPortfolio.USDT || 0);

        const userEl = document.createElement('div');
        userEl.style = "background: #2a2a2a; border-left: 4px solid #42a5f5; border-radius: 8px; padding: 15px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;";
        userEl.innerHTML = `
            <div>
                <div style="font-weight: bold; color: #fff; font-size: 16px;">${user.name} <span style="font-size: 12px; color: #aaa; font-weight: normal; margin-left: 5px;">(${user.mobile})</span></div>
                <div style="font-size: 12px; color: #888; margin-top: 4px;">Joined: ${user.joinDate}</div>
            </div>
            <div style="text-align: right;">
                <div style="font-size: 12px; color: #aaa;">Total Invested: <span style="font-weight: bold; color: #ab47bc;">₹${(userPortfolio.Invested || 0).toLocaleString('en-IN')}</span></div>
                <div style="font-size: 12px; color: #aaa; margin-top: 4px;">Running Bal: <span style="font-weight: bold; color: #26a69a;">₹${currentRunningBal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
            </div>
        `;
        adminUsersList.appendChild(userEl);
    });
}

adminPendingList.addEventListener('click', async (e) => {
    if (e.target.classList.contains('btn-view-proof-deposit')) {
        const depositId = e.target.getAttribute('data-deposit-id');
        const pendingDeposits = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS)) || [];
        const deposit = pendingDeposits.find(d => d.id === parseInt(depositId));
        if (deposit && deposit.proofImage) {
            openImageInNewTab(deposit.proofImage);
        }
    }
    if (e.target.classList.contains('btn-approve-deposit')) {
        const depositId = e.target.getAttribute('data-deposit-id');
        if (confirm("Are you sure you want to approve this deposit?")) {
            await approveDeposit(parseInt(depositId));
        }
    }
    if (e.target.classList.contains('btn-decline-deposit')) {
        const depositId = e.target.getAttribute('data-deposit-id');
        if (confirm("Are you sure you want to DECLINE this deposit?")) {
            await declineDeposit(parseInt(depositId));
        }
    }
});

async function approveDeposit(depositId) {
    let pendingDeposits = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS)) || [];
    const depositIndex = pendingDeposits.findIndex(d => d.id === depositId);
    if (depositIndex === -1) return alert("Deposit not found.");

    const deposit = pendingDeposits[depositIndex];
    
    const userData = await fetchUserFullData(deposit.userMobile);
    if (!userData) return alert("Network error: Could not fetch user data.");
    let { userPortfolio, userHistory } = userData;

    userPortfolio.Invested = (userPortfolio.Invested || 0) + deposit.investAmount;
    userPortfolio.animation = { startTime: Date.now(), endTime: Date.now() + 15 * 60 * 1000, startBalance: userPortfolio.USDT, targetIncrease: deposit.returnAmount };
    
    userHistory.unshift({ type: 'Deposit', amount: deposit.investAmount, status: 'Approved', date: new Date().toLocaleString() });

    localStorage.setItem(getPortfolioKey(deposit.userMobile), JSON.stringify(userPortfolio));
    localStorage.setItem(getHistoryKey(deposit.userMobile), JSON.stringify(userHistory));
    syncUserData(deposit.userMobile);

    if (userAuth && userAuth.mobile === deposit.userMobile) {
        portfolio = userPortfolio;
        transactionHistory = userHistory;
        if (!uiAnimationInterval) uiAnimationInterval = setInterval(() => updatePortfolioUI(symbolSelect.value), 1000);
    }
    pendingDeposits.splice(depositIndex, 1);
    localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS, JSON.stringify(pendingDeposits));
    syncGlobalData();
    renderAdminPanel();
    alert(`Deposit approved. Balance will update over 15 minutes.`);
}

async function declineDeposit(depositId) {
    let pendingDeposits = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS)) || [];
    const depositIndex = pendingDeposits.findIndex(d => d.id === depositId);
    if (depositIndex === -1) return alert("Deposit not found.");

    const deposit = pendingDeposits[depositIndex];
    
    const userData = await fetchUserFullData(deposit.userMobile);
    if (!userData) return alert("Network error: Could not fetch user data.");
    let { userHistory } = userData;

    userHistory.unshift({ type: 'Deposit', amount: deposit.investAmount, status: 'Declined', date: new Date().toLocaleString() });

    localStorage.setItem(getHistoryKey(deposit.userMobile), JSON.stringify(userHistory));
    syncUserData(deposit.userMobile);
    
    if (userAuth && userAuth.mobile === deposit.userMobile) {
        transactionHistory = userHistory;
    }
    
    pendingDeposits.splice(depositIndex, 1);
    localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_DEPOSITS, JSON.stringify(pendingDeposits));
    syncGlobalData();
    renderAdminPanel();
}

adminWithdrawalList.addEventListener('click', async (e) => {
    if (e.target.classList.contains('btn-view-proof-withdrawal')) {
        const reqId = e.target.getAttribute('data-withdraw-id');
        const pendingWithdrawals = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS)) || [];
        const req = pendingWithdrawals.find(d => d.id === parseInt(reqId));
        if (req && req.proofImage) {
            openImageInNewTab(req.proofImage);
        }
    }
    if (e.target.classList.contains('btn-approve-withdrawal')) {
        const reqId = e.target.getAttribute('data-withdraw-id');
        if (confirm("Have you verified the tax payment? Clicking OK will approve and deduct the withdrawal.")) {
            approveWithdrawal(parseInt(reqId));
        }
    }
    if (e.target.classList.contains('btn-decline-withdrawal')) {
        const reqId = e.target.getAttribute('data-withdraw-id');
        if (confirm("Are you sure you want to DECLINE this withdrawal?")) {
            declineWithdrawal(parseInt(reqId));
        }
    }
});

function openImageInNewTab(base64Image) {
    const win = window.open();
    win.document.title = "Payment Proof";
    win.document.body.innerHTML = `<div style="display:flex; justify-content:center; align-items:center; min-height:100vh; background:#121212; margin:0;"><img src="${base64Image}" style="max-width:100%; max-height:100vh; border-radius:8px; box-shadow:0 4px 15px rgba(0,0,0,0.5);" /></div>`;
}

function approveWithdrawal(reqId) {
    let pendingWithdrawals = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS)) || [];
    const reqIndex = pendingWithdrawals.findIndex(d => d.id === reqId);
    if (reqIndex === -1) return alert("Request not found.");

    const req = pendingWithdrawals[reqIndex];
    const userPortfolioKey = getPortfolioKey(req.userMobile);
    let userPortfolio = JSON.parse(localStorage.getItem(userPortfolioKey)) || { ...defaultPortfolio };

    userPortfolio.USDT = Math.max(0, userPortfolio.USDT - req.withdrawAmount);
    localStorage.setItem(userPortfolioKey, JSON.stringify(userPortfolio));
    syncUserData(req.userMobile);

    if (userAuth && userAuth.mobile === req.userMobile) {
        portfolio = userPortfolio;
        updatePortfolioUI(symbolSelect.value);
    }

    addTransaction(req.userMobile, 'Withdrawal', req.withdrawAmount, 'Paid');
    pendingWithdrawals.splice(reqIndex, 1);
    localStorage.setItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS, JSON.stringify(pendingWithdrawals));
    syncGlobalData();
    renderAdminPanel();
    alert(`Withdrawal finalized.`);
}

function declineWithdrawal(reqId) {
    let pendingWithdrawals = JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEYS.PENDING_WITHDRAWALS)) || [];
    const reqIndex = pendingWithdrawals.findIndex(d => d.id === reqId);
    if (reqIndex === -1) return alert("Request not found.");

    const req = pendingWithdrawals[reqIndex];
    addTransaction(req.userMobile, 'Withdrawal', req.withdrawAmount, 'Declined');
    
    pendingWithdrawals.splice(reqIndex, 1);
    localStorage.setItem('pendingWithdrawals', JSON.stringify(pendingWithdrawals));
    syncGlobalData();
    renderAdminPanel();
}

const btnAdminSaveQr = document.getElementById('btn-admin-save-qr');
const btnAdminRemoveQr = document.getElementById('btn-admin-remove-qr');

if (btnAdminSaveQr) {
    btnAdminSaveQr.addEventListener('click', () => {
        const fileInput = document.getElementById('admin-upload-qr-file');
        if (!fileInput.files.length) return alert('Please select an image file first.');
        const reader = new FileReader();
        reader.onload = function(e) {
            localStorage.setItem('globalQRCode', e.target.result);
            loadGlobalQR();
            syncGlobalData(); 
            alert('Global QR Code updated successfully!');
            fileInput.value = '';
        };
        reader.readAsDataURL(fileInput.files[0]);
    });
}
if (btnAdminRemoveQr) {
    btnAdminRemoveQr.addEventListener('click', () => {
        if (confirm("Are you sure you want to remove the global QR code?")) {
            localStorage.setItem('globalQRCode', ''); 
            loadGlobalQR();
            syncGlobalData(); 
            alert('Global QR Code removed.');
        }
    });
}

btnAdminSearch.addEventListener('click', () => {
    renderUsersList(adminSearchMobile.value.trim());
});

btnAdminClearSearch.addEventListener('click', () => {
    adminSearchMobile.value = '';
    renderUsersList();
});

btnCloseAdminPanel.addEventListener('click', () => {
    adminPanelModal.style.display = 'none';
    currentAdminToken = ''; 
});

let currentMarketPrice = 0; 

let priceIntervalId = null;
let isFetchingTicker = false;
let currentChartSymbol = ''; 
let currentChartInterval = '';

async function fetchLivePrice(symbol) {
    const endpoints = [
        `https://api.binance.com/api/v3/ticker/price?symbol=${symbol.toUpperCase()}`,
        `https://api1.binance.com/api/v3/ticker/price?symbol=${symbol.toUpperCase()}`,
        `https://api.mexc.com/api/v3/ticker/price?symbol=${symbol.toUpperCase()}`
    ];
    
    for (let url of endpoints) {
        try {
            const response = await fetch(url);
            if (!response.ok) continue;
            const data = await response.json();
            if (data && data.price) return parseFloat(data.price);
        } catch (err) { }
    }
    return null;
}

function loadTradingViewWidget(symbol, interval) {
    const container = document.getElementById('chart-container');
    container.innerHTML = ''; 

    const intervalMap = { '1m': '1', '15m': '15', '1h': '60', '1d': 'D', '1w': 'W' };
    const tvInterval = intervalMap[interval] || '1';
    
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
        new TradingView.widget({
            "autosize": true,
            "symbol": `BINANCE:${symbol.toUpperCase()}`,
            "interval": tvInterval,
            "timezone": "Etc/UTC",
            "theme": "dark",
            "style": "1",
            "locale": "en",
            "enable_publishing": false,
            "backgroundColor": "#121212",
            "gridColor": "#2B2B43",
            "hide_top_toolbar": false,
            "hide_legend": false,
            "save_image": false,
            "container_id": "chart-container"
        });
    };
    container.appendChild(script);
}

function startLivePriceTicker(symbol) {
    if (priceIntervalId) clearInterval(priceIntervalId);
    
    fetchLivePrice(symbol).then(price => {
        if (price && currentChartSymbol === symbol) {
            currentMarketPrice = price;
            orderPriceInput.value = currentMarketPrice.toFixed(2);
        }
    });

    priceIntervalId = setInterval(async () => {
        if (isFetchingTicker) return; 
        isFetchingTicker = true;
        try {
            const price = await fetchLivePrice(symbol);
            if (price && currentChartSymbol === symbol) {
                currentMarketPrice = price;
                orderPriceInput.value = currentMarketPrice.toFixed(2);
            }
        } catch (err) {}
        finally {
            isFetchingTicker = false;
        }
    }, 4000);
}

function updatePortfolioUI(symbol) {
    if (!portfolio) return;
    let displayUSDT = portfolio.USDT || 0;
    
    if (portfolio.animation) {
        const now = Date.now();
        if (now < portfolio.animation.endTime) {
            const progress = (now - portfolio.animation.startTime) / (portfolio.animation.endTime - portfolio.animation.startTime);
            const startBal = portfolio.animation.startBalance !== undefined ? portfolio.animation.startBalance : portfolio.USDT;
            displayUSDT = startBal + (portfolio.animation.targetIncrease * progress);
        } else {
            const startBal = portfolio.animation.startBalance !== undefined ? portfolio.animation.startBalance : portfolio.USDT;
            portfolio.USDT = startBal + portfolio.animation.targetIncrease;
            displayUSDT = portfolio.USDT;
            addTransaction(userAuth.mobile, 'Bonus', portfolio.animation.targetIncrease, 'Completed');
            delete portfolio.animation;
            savePortfolio();
            if (uiAnimationInterval) {
                clearInterval(uiAnimationInterval);
                uiAnimationInterval = null;
            }
            alert("Your running balance has been fully updated with the investment return!");
        }
    }

    balanceUsdtLabel.style.color = '#26a69a';
    balanceUsdtLabel.style.fontWeight = 'bold';
    balanceUsdtLabel.style.fontSize = '20px';
    balanceUsdtLabel.innerText = `₹${displayUSDT.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    if (cryptoHoldingLabel) {
        const usdtRunningAmount = displayUSDT / CONFIG.INR_PER_USDT;
        cryptoHoldingLabel.style.color = '#42a5f5';
        cryptoHoldingLabel.style.fontWeight = 'bold';
        cryptoHoldingLabel.style.fontSize = '20px';
        cryptoHoldingLabel.innerText = `$${usdtRunningAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    if (balanceInvestLabel) {
        balanceInvestLabel.style.color = '#ab47bc';
        balanceInvestLabel.style.fontWeight = 'bold';
        balanceInvestLabel.style.fontSize = '20px';
        const investedAmount = portfolio.Invested || 0;
        balanceInvestLabel.innerText = `₹${investedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
}

function savePortfolio() {
    const key = getPortfolioKey();
    if (key) {
        localStorage.setItem(key, JSON.stringify(portfolio));
        if (userAuth) syncUserData(userAuth.mobile);
    }
}

btnTriggerBuy.addEventListener('click', () => {
    actionBar.style.display = 'none';
    orderFormContainer.style.display = 'block';
});

btnTriggerSell.addEventListener('click', () => {
    actionBar.style.display = 'none';
    orderFormContainer.style.display = 'block';
});

btnCloseOrder.addEventListener('click', () => {
    orderFormContainer.style.display = 'none';
    actionBar.style.display = 'flex';
});

btnBuy.addEventListener('click', () => {
    const amount = parseFloat(orderAmountInput.value);
    if (isNaN(amount) || amount <= 0) return alert('Enter a valid amount');
    if (currentMarketPrice <= 0) return alert('Market price is still loading, please wait a second.');

    const costInUSDT = amount * currentMarketPrice;
    const costInINR = costInUSDT * CONFIG.INR_PER_USDT; 
    const baseCoin = symbolSelect.value.replace('USDT', '');
    
    if (typeof portfolio[baseCoin] === 'undefined') portfolio[baseCoin] = 0;
    if (costInINR > portfolio.USDT) return alert('Insufficient INR balance');

    portfolio.USDT -= costInINR;
    portfolio[baseCoin] += amount;
    savePortfolio();
    addTransaction(userAuth.mobile, `Buy ${baseCoin}`, costInINR, 'Completed');
    updatePortfolioUI(symbolSelect.value);
    orderAmountInput.value = ''; 
    orderFormContainer.style.display = 'none'; 
    actionBar.style.display = 'flex';
});

btnSell.addEventListener('click', () => {
    const amount = parseFloat(orderAmountInput.value);
    if (isNaN(amount) || amount <= 0) return alert('Enter a valid amount');
    if (currentMarketPrice <= 0) return alert('Market price is still loading, please wait a second.');

    const revenueInUSDT = amount * currentMarketPrice;
    const revenueInINR = revenueInUSDT * CONFIG.INR_PER_USDT; 
    const baseCoin = symbolSelect.value.replace('USDT', '');
    
    if (typeof portfolio[baseCoin] === 'undefined') portfolio[baseCoin] = 0;
    if (amount > portfolio[baseCoin]) return alert(`Insufficient ${baseCoin} balance`);

    portfolio[baseCoin] -= amount;
    portfolio.USDT += revenueInINR;
    savePortfolio();
    addTransaction(userAuth.mobile, `Sell ${baseCoin}`, revenueInINR, 'Completed');
    updatePortfolioUI(symbolSelect.value);
    orderAmountInput.value = ''; 
    orderFormContainer.style.display = 'none'; 
    actionBar.style.display = 'flex';
});

btnReset.addEventListener('click', () => {
    if (!confirm("Are you sure you want to reset your portfolio back to ₹0 INR?")) return;
    portfolio = { ...defaultPortfolio };
    
    if (uiAnimationInterval) {
        clearInterval(uiAnimationInterval);
        uiAnimationInterval = null;
    }
    
    savePortfolio();
    updatePortfolioUI(symbolSelect.value);
});

async function loadChart(symbol, interval) {
    currentChartSymbol = symbol;
    currentChartInterval = interval;
    currentMarketPrice = 0; 
    orderPriceInput.value = '---';
    isFetchingTicker = false; 
    
    updatePortfolioUI(symbol);
    loadTradingViewWidget(symbol, interval);
    startLivePriceTicker(symbol);
}

loadChart(symbolSelect.value, intervalSelect.value);

symbolSelect.addEventListener('change', () => loadChart(symbolSelect.value, intervalSelect.value));
intervalSelect.addEventListener('change', () => loadChart(symbolSelect.value, intervalSelect.value));

});

