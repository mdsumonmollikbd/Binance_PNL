// ✅ IndexedDB Setup
let db;
const request = indexedDB.open("CoinInputDB", 1);

request.onupgradeneeded = function(event) {
  db = event.target.result;
  db.createObjectStore("coins", { keyPath: "coin" });
};

request.onsuccess = function(event) {
  db = event.target.result;
};

// ✅ Auto Fill on Coin Name blur
document.getElementById('coinName').addEventListener('blur', function() {
  const coin = this.value.trim();
  if (!coin || !db) return;
  
  const tx = db.transaction("coins", "readonly");
  const store = tx.objectStore("coins");
  const request = store.get(coin);
  
  request.onsuccess = function() {
    const data = request.result;
    if (!data) return;
    
    document.getElementById('entryPrice').value = data.entry || '';
    document.getElementById('exitPrice').value = data.exit || '';
    document.getElementById('leverage').value = data.leverage || '';
    document.getElementById('positionType').value = data.position || 'long';
    document.getElementById('referralCode').value = data.referral || '';
  };
});

// ✅ Save Coin Data
function saveCoinDataIndexedDB() {
  const coin = document.getElementById('coinName').value.trim();
  if (!coin) return alert("Enter Coin Name");
  
  const data = {
    coin,
    entry: document.getElementById('entryPrice').value.trim(),
    exit: document.getElementById('exitPrice').value.trim(),
    leverage: document.getElementById('leverage').value.trim(),
    position: document.getElementById('positionType').value,
    referral: document.getElementById('referralCode').value.trim() || document.getElementById('referralOption').value
  };
  
  const tx = db.transaction("coins", "readwrite");
  const store = tx.objectStore("coins");
  store.put(data);
  
  tx.oncomplete = () => alert(`✅ Saved data for ${coin}`);
}

// ✅ Reset/Delete Coin Data
function resetCoinDataIndexedDB() {
  const coin = document.getElementById('coinName').value.trim();
  if (!coin || !db) return alert("Enter Coin Name");
  
  const tx = db.transaction("coins", "readwrite");
  const store = tx.objectStore("coins");
  store.delete(coin);
  
  tx.oncomplete = () => alert(`🗑️ Deleted saved data for ${coin}`);
}

// ✅ Main Calculation Logic
function calculate() {
  const entryStr = document.getElementById('entryPrice').value.trim();
  const exitStr = document.getElementById('exitPrice').value.trim();
  const levStr = document.getElementById('leverage').value.trim();
  const positionType = document.getElementById('positionType').value;
  const coinName = document.getElementById('coinName').value.trim();
  const customCode = document.getElementById('referralCode').value.trim();
  const selectedCode = document.getElementById('referralOption').value;
  
  const finalCode = customCode || selectedCode || '-';
  const fullCoinLabel = coinName ? coinName + ' Perpetual' : '-';
  
  const entry = Number(entryStr);
  const exit = Number(exitStr);
  const lev = Number(levStr);
  
  if (!entryStr || !exitStr || !levStr || isNaN(entry) || isNaN(exit) || isNaN(lev)) {
    alert("Please enter valid numbers in all fields.");
    return;
  }
  if (entry <= 0 || exit <= 0 || lev <= 0) {
    alert("All values must be positive.");
    return;
  }
  
  const margin = 50;
  const positionSize = margin * lev;
  
  const profitLoss = positionType === 'long' ?
    positionSize * (exit - entry) / entry :
    positionSize * (entry - exit) / entry;
  
  const roi = (profitLoss / margin) * 100;
  
  const formatPercent = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false
  });
  
  const sign = roi > 0 ? '+' : roi < 0 ? '−' : '';
  const formatted = formatPercent.format(Math.abs(roi));
  
  document.getElementById('roiOverlay').innerHTML = `
    <span class="roi-sign">${sign}</span>
    <span class="roi-value">${formatted}%</span>
  `;
  document.getElementById('roiOverlay').classList.remove('green-text', 'red-text');
  document.getElementById('roiOverlay').classList.add(roi < 0 ? 'red-text' : 'green-text');
  
  document.getElementById('valType').textContent = positionType === 'long' ? 'Long' : 'Short';
  document.getElementById('valType').classList.remove('green-text', 'red-text');
  document.getElementById('valType').classList.add(positionType === 'long' ? 'green-text' : 'red-text');
  
  document.getElementById('valLev').textContent = levStr + 'x';
  document.getElementById('valLev').style.color = '#FFFFFF';
  
  document.getElementById('valEntry').textContent = entryStr;
  document.getElementById('valExit').textContent = exitStr;
  document.getElementById('valCoin').textContent = fullCoinLabel;
  document.getElementById('valReferral').textContent = finalCode;
  
  const overlayIds = ['valEntry', 'valExit', 'valType', 'valLev', 'valCoin', 'valReferral'];
  overlayIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.fontFamily = id === 'valType' || id === 'valReferral' ?
        "'Jaldi', sans-serif" :
        "'Inter', sans-serif";
    }
  });
  
  const qrContainer = document.getElementById('qrContainer');
  qrContainer.innerHTML = '';
  new QRCode(qrContainer, {
    text: finalCode !== '-' ? finalCode : 'Binance',
    width: 60,
    height: 60,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
  
  document.getElementById('imageCard').style.display = 'block';
  document.getElementById('actionButtons').style.display = 'flex';
}

// ✅ PNG Export Logic (White line fix with cropping)
function triggerDownload() {
  setTimeout(() => {
    downloadImage();
  }, 100);
}

function downloadImage() {
  const target = document.getElementById('imageCard');
  target.style.display = 'block';
  
  html2canvas(target, {
    backgroundColor: null,
    scale: 4,
    useCORS: true,
    scrollY: -window.scrollY,
    allowTaint: false,
    logging: false
  }).then(canvas => {
    const coin = document.getElementById('coinName').value.trim() || 'Futures';
    const now = new Date();
    
    const day = now.getDate().toString().padStart(2, '0');
    const month = now.toLocaleString('en-US', { month: 'long' });
    const year = now.getFullYear();
    
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    
    const timeStr = `${hours}:${minutes} ${ampm}`;
    const dateStr = `${day} ${month} ${year}`;
    const fileName = `${coin} | ${dateStr} | ${timeStr}.png`;
    
    // ✅ Cropping to remove white line
    const cropped = document.createElement('canvas');
    const ctx = cropped.getContext('2d');
    cropped.width = canvas.width;
    cropped.height = canvas.height - 4;
    ctx.drawImage(canvas, 0, 0);
    
    const link = document.createElement('a');
    link.href = cropped.toDataURL('image/png');
    link.download = fileName;
    link.click();
  }).catch(err => {
    alert("Download failed: " + err.message);
  });
}

// ✅ Auto Uppercase for Coin Name
document.getElementById('coinName').addEventListener('input', function() {
  this.value = this.value.toUpperCase();
});

// ✅ Trigger calculate on Enter key
document.querySelectorAll('input').forEach(input => {
  input.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') calculate();
  });
});

// ✅ Copy Coin Name Text
document.getElementById('copyCoinBtn').addEventListener('click', function() {
  const coinInput = document.getElementById('coinName');
  const text = coinInput.value.trim();

  if (!text) {
    alert("⚠️ No text to copy!");
    return;
  }

  navigator.clipboard.writeText(text).then(() => {
    // কপি হলে ফিডব্যাক
    this.innerHTML = '<i class="fas fa-check"></i>';
    setTimeout(() => {
      this.innerHTML = '<i class="fas fa-copy"></i>';
    }, 1500);
  }).catch(err => {
    alert("❌ Copy failed: " + err);
  });
});



