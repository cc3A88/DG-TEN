// ======【新增】永久鎖死工具（前端版）======
// key 常數
const LOCK_KEY = 'permaLock';
const LOCK_REASON_KEY = 'permaLockReason';
const TRIAL_START_KEY = 'trialStartAt'; // 首次登入時間（ms）

function isLocked() {
  try { return localStorage.getItem(LOCK_KEY) === '1'; } catch { return false; }
}
function renderLocked() {
  const reason = (localStorage.getItem(LOCK_REASON_KEY) || '試用時間已到（超過 10 分鐘）');
  document.body.innerHTML = `
    <div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#0d1117;">
      <div style="max-width:480px;padding:28px;border-radius:12px;background:#161b22;border:1px solid #21262d;box-shadow:0 8px 24px rgba(0,0,0,.45);text-align:center;font-family:Roboto,system-ui,-apple-system,'Segoe UI',sans-serif;">
        <div style="font-size:20px;color:#58a6ff;font-weight:700;margin-bottom:10px;">系統已鎖定</div>
        <div style="color:#c9d1d9;line-height:1.6;margin-bottom:16px;">${reason}<br/>此裝置將無法再開啟本頁。</div>
        <div style="font-size:12px;color:#8b949e;">（※ 清除瀏覽資料/換瀏覽器仍可繞過；要不可逆需接後端授權）</div>
      </div>
    </div>
  `;
}
function enforceLock(reason = '試用時間已到（超過 10 分鐘）') {
  try {
    localStorage.setItem(LOCK_KEY, '1');
    localStorage.setItem(LOCK_REASON_KEY, reason);
  } catch {}
  renderLocked();
}
function checkLockOnLoad() {
  if (isLocked()) { renderLocked(); return true; }
  let started = null;
  try { started = parseInt(localStorage.getItem(TRIAL_START_KEY) || '', 10); } catch {}
  if (Number.isFinite(started)) {
    const elapsed = Date.now() - started;
    if (elapsed >= 10 * 60 * 1000) {
      enforceLock();
      return true;
    }
  }
  return false;
}
// 進站即檢查（若已鎖，終止後續程式）
if (checkLockOnLoad()) { throw new Error('Device permanently locked.'); }

// ==== 登入UI元素 ====
const loginContainer = document.querySelector('.login-container');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const loginStatusEl = document.getElementById('login-status');
const appContainer = document.querySelector('.app-container');

// ==== 登入密碼（沿用你的）====
const validPasswords = ['trial1', 'trial2', 'trial3', 'trial4', 'trial5'];
let isAppDisabled = false;

// ==== 【修改】登入邏輯：首次成功登入記錄開始時間 ====
function checkPassword() {
    if (isLocked()) { renderLocked(); return; }
    const enteredPassword = passwordInput.value;
    if (validPasswords.includes(enteredPassword)) {
        // 首次成功登入記錄起始時間（只記一次）
        try {
            if (!localStorage.getItem(TRIAL_START_KEY)) {
                localStorage.setItem(TRIAL_START_KEY, String(Date.now()));
            }
        } catch {}
        loginContainer.style.display = 'none';
        appContainer.style.display = 'block';
        initializeApp();
    } else {
        loginStatusEl.textContent = '密碼錯誤，請重新輸入';
        loginStatusEl.style.color = '#ff6347';
    }
}
loginBtn.addEventListener('click', checkPassword);
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') checkPassword();
});

// ==== UI 元素 (應用程式) ====
const historyEl = document.getElementById('history');
const probBEl = document.getElementById('prob-B');
const probPEl = document.getElementById('prob-P');
const probTEl = document.getElementById('prob-T');
const suggestionEl = document.getElementById('suggestion');

const btnB = document.getElementById('btn-B');
const btnP = document.getElementById('btn-P');
const btnT = document.getElementById('btn-T');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');

const currentCapitalEl = document.getElementById('current-capital');
const currentStakeEl = document.getElementById('current-stake');
const lossStreakEl = document.getElementById('loss-streak');
const totalProfitEl = document.getElementById('total-profit');
const timeRemainingEl = document.getElementById('time-remaining');
const setCapital5000Btn = document.getElementById('set-capital-5000');
const setCapital10000Btn = document.getElementById('set-capital-10000');
const setCapital20000Btn = document.getElementById('set-capital-20000');
const setCapital30000Btn = document.getElementById('set-capital-30000');
const setCapital40000Btn = document.getElementById('set-capital-40000');
const setCapital50000Btn = document.getElementById('set-capital-50000');
const btnWin = document.getElementById('btn-win');
const btnLose = document.getElementById('btn-lose');

const allButtons = [btnB, btnP, btnT, btnUndo, btnReset, btnWin, btnLose, setCapital5000Btn, setCapital10000Btn, setCapital20000Btn, setCapital30000Btn, setCapital40000Btn, setCapital50000Btn];

const canvasBigRoad = document.getElementById('canvas-bigRoad');

// ==== 全域變數 ====
let gameHistory = [];
let aiPredictor;

let initialCapital = 10000;
let currentCapital = initialCapital;
let currentStake = 0; // 追蹤當前下注金額
let lossStreak = 0;
let totalProfit = 0;
const profitLimit = initialCapital * 0.05 * 5; // 5% of capital, 5 times

// ==== 核心邏輯函式（未動到你的分析與訓練，只保留原寫法）====
function initializeModel() {
    if (typeof brain !== 'undefined') {
        aiPredictor = new brain.NeuralNetwork();
        const trainingData = [
            { input: [1, 0, 1, 0], output: [1, 0, 0] },
            { input: [0, 1, 0, 1], output: [0, 1, 0] },
            { input: [1, 1, 1, 1], output: [1, 0, 0] },
            { input: [0, 0, 0, 0], output: [0, 1, 0] },
            { input: [1, 1, 0, 0], output: [1, 0, 0] },
            { input: [1, 0, 0, 1], output: [1, 0, 0] }
        ];
        aiPredictor.train(trainingData);
        setInitialCapital(initialCapital);
    } else {
        console.error('Brain.js library is not loaded. Please check your HTML script tag.');
        suggestionEl.innerHTML = 'AI 模組載入失敗，請檢查主控台';
    }
}

function setInitialCapital(amount) {
    initialCapital = amount;
    currentCapital = initialCapital;
    lossStreak = 0;
    totalProfit = 0;
    updateUI();
}

function calculateStakeAmount() {
    switch(lossStreak) {
        case 0: return initialCapital * 0.05; // 第一關：5%
        case 1: return initialCapital * 0.15; // 第二關：15%
        case 2: return initialCapital * 0.30; // 第三關：30%
        case 3: return initialCapital * 0.50; // 第四關：50%
        default: return 0; // 四關皆輸不建議下注
    }
}

function predictNextResult() {
    if (isAppDisabled) {
        currentStake = 0;
        suggestionEl.innerHTML = `程式已停止運作`;
        return;
    }

    if (lossStreak >= 4) {
        suggestionEl.innerHTML = `四關皆敗，下注建議：休息`;
        currentStake = 0;
        return;
    }

    if (!aiPredictor) {
        suggestionEl.innerHTML = 'AI 模組載入失敗，請檢查主控台';
        return;
    }

    if (gameHistory.length < 4) {
        probBEl.textContent = '—';
        probPEl.textContent = '—';
        probTEl.textContent = '—';
        suggestionEl.innerHTML = '請輸入至少四局紀錄';
        return;
    }

    const lastFour = gameHistory.slice(-4);
    const input = lastFour.flatMap(result => {
        if (result === 'B') return [1];
        if (result === 'P') return [0];
        return [0.5];
    });

    const predictionOutput = aiPredictor.run(input);
    const [probB, probP, probT] = predictionOutput;

    probBEl.textContent = (probB * 100).toFixed(2);
    probPEl.textContent = (probP * 100).toFixed(2);
    probTEl.textContent = (probT * 100).toFixed(2);

    const probabilities = [
        { label: '莊家', value: probB },
        { label: '閒家', value: probP },
        { label: '和局', value: probT }
    ].sort((a, b) => b.value - a.value);

    const highestProb = probabilities[0];
    const secondHighestProb = probabilities[1];
    const probDifference = highestProb.value - secondHighestProb.value;
    let suggestedBet = '觀望';

    const bankerCount = gameHistory.filter(r => r === 'B').length;
    const playerCount = gameHistory.filter(r => r === 'P').length;
    const bpDifference = Math.abs(bankerCount - playerCount);
    const probThreshold = (bpDifference <= 3) ? 0.45 : 0.3;

    if (probDifference > probThreshold) {
        if (gameHistory.length <= 26) {
            suggestedBet = `建議下注：${highestProb.label}`;
        } else {
            if (highestProb.label === '莊家') suggestedBet = '建議下注：閒家';
            else if (highestProb.label === '閒家') suggestedBet = '建議下注：莊家';
            else suggestedBet = '觀望';
        }
    }

    // 每次預測時，更新當前的下注金額
    currentStake = calculateStakeAmount();

    suggestionEl.innerHTML =
      `${highestProb.label} 勝率：${(highestProb.value * 100).toFixed(2)}%<br>` +
      `下注建議：${suggestedBet} <br> 下注金額: ${currentStake.toFixed(2)}`;
}

function handleWin() {
    if (isAppDisabled) return;
    currentCapital += currentStake;
    totalProfit += currentStake;
    lossStreak = 0;
    updateUI();
}

function handleLose() {
    if (isAppDisabled) return;
    currentCapital -= currentStake;
    totalProfit -= currentStake;
    lossStreak++;
    updateUI();
}

function handleResult(result) {
    if (isAppDisabled) return;
    gameHistory.push(result);
    updateUI();
}

function handleUndo() {
    if (isAppDisabled) return;
    if (gameHistory.length > 0) {
        gameHistory.pop();
        updateUI();
    }
}

function handleReset() {
    if (isAppDisabled) return;
    gameHistory = [];
    lossStreak = 0;
    currentCapital = initialCapital;
    totalProfit = 0;
    updateUI();
}

function checkAndDisableApp() {
    if (isAppDisabled) return;
    if (totalProfit >= profitLimit) {
        disableApp('已達盈利目標，程式停止運作');
        return;
    }
}

function disableApp(reason) {
    isAppDisabled = true;
    allButtons.forEach(btn => btn.disabled = true);
    suggestionEl.innerHTML = reason ? `程式已停止運作：${reason}` : `程式已停止運作`;
}

function updateUI() {
    historyEl.textContent = gameHistory.length > 0 ? gameHistory.join(' ') : '—';
    currentCapitalEl.textContent = currentCapital.toFixed(2);
    currentStakeEl.textContent = currentStake.toFixed(2);
    lossStreakEl.textContent = lossStreak;
    totalProfitEl.textContent = totalProfit.toFixed(2);
    checkAndDisableApp();
    predictNextResult();
}

function handleCapitalButtonClick(e) {
    if (isAppDisabled) return;
    document.querySelectorAll('.button-group .neon-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    const amount = parseInt(e.target.textContent.replace(/,/g, ''), 10);
    setInitialCapital(amount);
}

// 綁定事件監聽器
function initializeApp() {
    isAppDisabled = false;
    allButtons.forEach(btn => btn.disabled = false);
    initializeModel();

    btnB.addEventListener('click', () => handleResult('B'));
    btnP.addEventListener('click', () => handleResult('P'));
    btnT.addEventListener('click', () => handleResult('T'));
    btnUndo.addEventListener('click', handleUndo);
    btnReset.addEventListener('click', handleReset);

    btnWin.addEventListener('click', handleWin);
    btnLose.addEventListener('click', handleLose);

    setCapital5000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital10000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital20000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital30000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital40000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital50000Btn.addEventListener('click', handleCapitalButtonClick);

    updateUI();

    // ======【修改】10分鐘試用時間（到時即永久鎖）======
    let timeInSeconds = 600; // 10 minutes
    const timer = setInterval(() => {
        if (isLocked()) {
            clearInterval(timer);
            renderLocked();
            return;
        }
        timeInSeconds--;
        const minutes = Math.floor(timeInSeconds / 60);
        const seconds = timeInSeconds % 60;
        timeRemainingEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        // 雙保險：用開始時間比對是否超時（避免使用者改系統時鐘）
        try {
            const started = parseInt(localStorage.getItem(TRIAL_START_KEY) || '', 10);
            if (Number.isFinite(started) && (Date.now() - started >= 10 * 60 * 1000)) {
                clearInterval(timer);
                enforceLock('試用時間已到（超過 10 分鐘）');
                return;
            }
        } catch {}

        if (timeInSeconds <= 0) {
            clearInterval(timer);
            enforceLock('試用時間已到');
        }
    }, 1000);

    // 頁面回到前景時再檢查一次（避免背景暫停計時）
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            try {
                const started = parseInt(localStorage.getItem(TRIAL_START_KEY) || '', 10);
                if (Number.isFinite(started) && (Date.now() - started >= 10 * 60 * 1000)) {
                    enforceLock('試用時間已到（背景計時）');
                }
            } catch {}
        }
    });
}