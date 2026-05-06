// DOM 元素
const nameInput = document.getElementById('name-input');
const addBtn = document.getElementById('add-btn');
const bulkInput = document.getElementById('bulk-input');
const bulkAddBtn = document.getElementById('bulk-add-btn');
const nameList = document.getElementById('name-list');
const totalCount = document.getElementById('total-count');
const clearAllBtn = document.getElementById('clear-all-btn');
const spinBtn = document.getElementById('spin-btn');
const canvas = document.getElementById('wheel-canvas');
const ctx = canvas.getContext('2d');
const modal = document.getElementById('result-modal');
const winnerName = document.getElementById('winner-name');
const closeModalBtn = document.getElementById('close-modal-btn');
const removeWinnerBtn = document.getElementById('remove-winner-btn');


const sortAllBtn = document.getElementById('sort-all-btn');
const sortModal = document.getElementById('sort-modal');
const sortResultList = document.getElementById('sort-result-list');
const closeSortModalBtn = document.getElementById('close-sort-modal-btn');

// 狀態
let items = [];
let colors = ['#FFFFFF', '#F9F9F9', '#EAEAEA', '#F2F2F2'];
let currentRotation = 0; // 當前旋轉角度
let isSpinning = false;
let currentWinnerIndex = -1;
let ytPlayer;
let isYtPlaying = false;

// 音效系統
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

// YouTube 背景音樂系統
function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player('youtube-player', {
        height: '0',
        width: '0',
        videoId: 'bH-mFLLYnZg', // 使用者指定的 Youtube Library 音樂
        playerVars: {
            'autoplay': 1,
            'controls': 0,
            'disablekb': 1,
            'fs': 0,
            'loop': 1,
            'playlist': 'bH-mFLLYnZg' // 為了讓單一影片循環播放，需要給定 playlist
        },
        events: {
            'onReady': onPlayerReady,
            'onStateChange': onPlayerStateChange
        }
    });
}

function onPlayerReady(event) {
    event.target.setVolume(20); // 音量調低避免太吵
    event.target.playVideo();
}

function onPlayerStateChange(event) {
    if (event.data === YT.PlayerState.PLAYING) {
        isYtPlaying = true;
    }
}

// 動態載入 YouTube Iframe API
const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
const firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

// 處理瀏覽器自動播放限制 (首次點擊後必定播放)
document.addEventListener('click', () => {
    if (ytPlayer && typeof ytPlayer.playVideo === 'function' && !isYtPlaying) {
        ytPlayer.playVideo();
    }
});

function playTickSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 0.05);

    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
}

function playWinSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.type = 'sine';
    
    osc.frequency.setValueAtTime(400, audioCtx.currentTime);
    osc.frequency.setValueAtTime(600, audioCtx.currentTime + 0.1);
    osc.frequency.setValueAtTime(800, audioCtx.currentTime + 0.2);
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime + 0.3);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.1);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

function startSpinSound(duration) {
    let delay = 30; // 初始間隔很短，轉很快
    let elapsed = 0;
    
    function tick() {
        if (!isSpinning) return;
        playTickSound();
        elapsed += delay;
        // 模擬輪盤變慢，延遲越來越長
        delay = 30 + Math.pow(elapsed / duration, 3) * 600; 
        if (elapsed < duration) {
            setTimeout(tick, delay);
        }
    }
    tick();
}

// 初始化
function init() {
    loadItems();
    drawWheel();
    updateUI();

    // 綁定事件
    addBtn.addEventListener('click', addItem);
    nameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addItem(); });
    bulkAddBtn.addEventListener('click', addBulkItems);
    clearAllBtn.addEventListener('click', clearAll);
    spinBtn.addEventListener('click', spinWheel);
    closeModalBtn.addEventListener('click', () => closeModal(false));
    removeWinnerBtn.addEventListener('click', () => closeModal(true));
    

    sortAllBtn.addEventListener('click', sortAllItems);
    closeSortModalBtn.addEventListener('click', () => sortModal.classList.remove('visible'));
}

// 名單操作
function addItem() {
    const text = nameInput.value.trim();
    if (text) {
        items.push(text);
        nameInput.value = '';
        saveAndRender();
    }
}

function addBulkItems() {
    const text = bulkInput.value.trim();
    if (text) {
        const newItems = text.split('\n').map(item => item.trim()).filter(item => item !== '');
        items = [...items, ...newItems];
        bulkInput.value = '';
        saveAndRender();
    }
}

function removeItem(index) {
    items.splice(index, 1);
    saveAndRender();
}

function clearAll() {
    if (confirm('確定要清空所有名單嗎？')) {
        items = [];
        saveAndRender();
    }
}

// 渲染清單
function renderList() {
    nameList.innerHTML = '';
    items.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'chip';
        li.innerHTML = `
            <span>${item}</span>
            <button class="remove-btn" onclick="removeItem(${index})" title="移除">×</button>
        `;
        nameList.appendChild(li);
    });
    totalCount.textContent = items.length;
}

// 更新 UI 狀態
function updateUI() {
    if (items.length > 0) {
        spinBtn.disabled = false;
        sortAllBtn.disabled = false;
    } else {
        spinBtn.disabled = true;
        sortAllBtn.disabled = true;
    }
}

function saveAndRender() {
    localStorage.setItem('luckyWheelItems', JSON.stringify(items));
    renderList();
    drawWheel();
    updateUI();
}

function loadItems() {
    const saved = localStorage.getItem('luckyWheelItems');
    if (saved) {
        items = JSON.parse(saved);
    } else {
        // 預設資料示範
        items = ['蘋果🍎', '香蕉🍌', '葡萄🍇', '西瓜🍉', '草莓🍓', '橘子🍊'];
    }
}

// 繪製轉盤
function drawWheel() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (items.length === 0) {
        // 沒有項目時畫一個空盤
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = '#f0f0f0';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#aaa';
        ctx.font = '20px Nunito';
        ctx.fillText('請新增名單', centerX, centerY);
        return;
    }

    const sliceAngle = (2 * Math.PI) / items.length;

    for (let i = 0; i < items.length; i++) {
        const startAngle = i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.stroke();
        
        // 繪製文字
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#333';
        ctx.font = 'bold 18px Nunito';
        
        // 如果文字太長，截斷
        let text = items[i];
        if (text.length > 8) {
            text = text.substring(0, 7) + '...';
        }
        ctx.fillText(text, radius - 20, 0);
        ctx.restore();
    }
    
    // 繪製中心圓
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.15, 0, 2 * Math.PI);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff6b6b';
    ctx.stroke();
}

// 抽籤邏輯
function spinWheel() {
    if (isSpinning || items.length === 0) return;
    
    isSpinning = true;
    spinBtn.disabled = true;
    
    // 隨機決定要轉幾圈 (至少轉 5 圈) + 一個額外角度
    const spinSpins = 5 + Math.random() * 5;
    const finalAngle = Math.random() * 360; // 最後停下的角度
    
    const targetRotation = currentRotation + (spinSpins * 360) + finalAngle;
    
    // 計算動畫時間 (稍微變化一點)
    const duration = 5000 + Math.random() * 2000;
    
    // 播放旋轉音效
    startSpinSound(duration);
    
    // 套用 CSS 動畫
    canvas.style.transition = `transform ${duration}ms cubic-bezier(0.1, 0.8, 0.1, 1)`;
    canvas.style.transform = `rotate(${targetRotation}deg)`;
    
    // 結算
    setTimeout(() => {
        currentRotation = targetRotation % 360;
        
        // 重置轉換以防止無限疊加 (選擇性，但要避免沒有動畫的跳躍)
        canvas.style.transition = 'none';
        canvas.style.transform = `rotate(${currentRotation}deg)`;
        
        // 計算贏家 (頂部指針是 270 度位置)
        // 轉盤順時針轉，所以頂部的項目索引算法：
        const sliceAngleDeg = 360 / items.length;
        
        // 計算旋轉後，原本在 0 度(右側)的點，被轉到了 currentRotation。
        // 而頂部指針在 270 度的位置。
        // 所以落在頂部的原始角度是: (270 - currentRotation + 360) % 360
        // 將這個角度除以一個 slice 的角度，就是選中的索引
        const topAngle = (270 - currentRotation + 360) % 360;
        let winnerIndex = Math.floor(topAngle / sliceAngleDeg);
        
        // 在 canvas 裡，第一塊 (index 0) 是從 0 度畫到 sliceAngleDeg。
        // 所以上述算法能正確對應到被抽中的項目。
        currentWinnerIndex = winnerIndex;
        
        showResult();
        
        isSpinning = false;
        updateUI();
    }, duration);
}

// 排序邏輯
function sortAllItems() {
    if (items.length === 0) return;
    
    // Fisher-Yates 隨機洗牌
    let shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    // 生成列表 HTML
    sortResultList.innerHTML = '';
    shuffled.forEach((item, index) => {
        const div = document.createElement('div');
        div.style.padding = '10px';
        div.style.borderBottom = '1px dashed #ccc';
        div.style.fontSize = '1.2rem';
        div.style.fontWeight = 'bold';
        div.style.color = '#333';
        // 第一名特別標示
        let rankColor = '#ff6b6b';
        if(index === 0) rankColor = '#e5b92e; font-size: 1.5rem';
        div.innerHTML = `<span style="display:inline-block; width: 50px; color: ${rankColor}">#${index + 1}</span> ${item}`;
        sortResultList.appendChild(div);
    });
    
    sortModal.classList.add('visible');
    playWinSound(); // 播放勝利音效
    fireConfetti(); // 撒紙花慶祝
}

// 結果顯示
function showResult() {
    winnerName.textContent = items[currentWinnerIndex];
    modal.classList.add('visible');
    playWinSound();
    fireConfetti();
}

function closeModal(remove) {
    if (remove && currentWinnerIndex >= 0) {
        items.splice(currentWinnerIndex, 1);
        currentRotation = 0; // 重置角度
        canvas.style.transform = `rotate(0deg)`;
        saveAndRender();
        currentWinnerIndex = -1;
    }
    modal.classList.remove('visible');
}

// 煙火特效
function fireConfetti() {
    if (typeof confetti === 'function') {
        var duration = 3000;
        var end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#ff6b6b', '#4facfe', '#f6d365', '#a1c4fd']
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#ff6b6b', '#4facfe', '#f6d365', '#a1c4fd']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }
}

// 啟動
window.onload = init;

// 將移除函式綁到 window 上讓 onclick 可以呼叫
window.removeItem = removeItem;
