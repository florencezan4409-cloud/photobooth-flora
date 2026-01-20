const video = document.getElementById('webcam');
const stripResult = document.getElementById('stripResult');
const startBtn = document.getElementById('startBtn');
const downloadBtn = document.getElementById('downloadBtn');
const timerDisplay = document.getElementById('timer');
const finalCanvas = document.getElementById('finalCanvas');

let selectedFilter = 'none';
let selectedStripCount = 1;
let capturedPhotos = [];

// Akses Kamera
navigator.mediaDevices.getUserMedia({ video: true })
    .then(stream => { video.srcObject = stream; })
    .catch(err => alert("Mohon izinkan akses kamera"));

// Efek Suara
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(freq, type, dur) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + dur);
    osc.stop(audioCtx.currentTime + dur);
}

// Kontrol UI
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedFilter = btn.dataset.filter;
        video.style.filter = selectedFilter;
    };
});

document.querySelectorAll('.strip-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.strip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedStripCount = parseInt(btn.dataset.count);
    };
});

// Ambil Foto
startBtn.onclick = async () => {
    capturedPhotos = [];
    stripResult.innerHTML = "Siap-siap...";
    downloadBtn.style.display = "none";

    for (let i = 0; i < selectedStripCount; i++) {
        await runTimer(3);
        playSound(150, 'square', 0.2); // Suara Cekrek
        takeSnap();
    }
    renderFinalStrip();
};

function runTimer(sec) {
    return new Promise(res => {
        let count = sec;
        let t = setInterval(() => {
            if(count > 0) playSound(800, 'sine', 0.1);
            timerDisplay.innerText = count > 0 ? count : "";
            if(count === 0) { clearInterval(t); res(); }
            count--;
        }, 1000);
    });
}

function takeSnap() {
    const tempCanvas = document.createElement('canvas');
    const targetW = 800; 
    const targetH = 600; 
    tempCanvas.width = targetW;
    tempCanvas.height = targetH;
    const ctx = tempCanvas.getContext('2d');
    
    // Logika Anti-Gepeng (Center Crop)
    const videoRatio = video.videoWidth / video.videoHeight;
    const targetRatio = targetW / targetH;
    let sW, sH, sx, sy;

    if (videoRatio > targetRatio) {
        sH = video.videoHeight;
        sW = video.videoHeight * targetRatio;
        sx = (video.videoWidth - sW) / 2;
        sy = 0;
    } else {
        sW = video.videoWidth;
        sH = video.videoWidth / targetRatio;
        sx = 0;
        sy = (video.videoHeight - sH) / 2;
    }

    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
    ctx.filter = selectedFilter;
    ctx.drawImage(video, sx, sy, sW, sH, 0, 0, targetW, targetH);
    
    capturedPhotos.push(tempCanvas.toDataURL('image/png'));
}

function renderFinalStrip() {
    const ctx = finalCanvas.getContext('2d');
    const imgW = 600;
    const imgH = 450;
    const pad = 50;
    
    finalCanvas.width = imgW + (pad * 2);
    finalCanvas.height = (imgH * capturedPhotos.length) + (pad * (capturedPhotos.length + 1)) + 100;

    ctx.fillStyle = '#001f3f'; // Navy
    ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

    let loaded = 0;
    capturedPhotos.forEach((src, i) => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
            ctx.fillStyle = "white";
            ctx.fillRect(pad-10, (pad + i*(imgH+pad))-10, imgW+20, imgH+20);
            ctx.drawImage(img, pad, pad + i*(imgH+pad), imgW, imgH);
            
            loaded++;
            if(loaded === capturedPhotos.length) {
                ctx.fillStyle = "white";
                ctx.font = "bold 40px Arial";
                ctx.textAlign = "center";
                ctx.fillText("✦ Flora's Booth ✦", finalCanvas.width/2, finalCanvas.height - 45);

                const finalImg = document.createElement('img');
                finalImg.src = finalCanvas.toDataURL();
                finalImg.className = "final-img-preview";
                
                stripResult.innerHTML = "";
                stripResult.appendChild(finalImg);
                downloadBtn.style.display = "block";
            }
        };
    });
}

downloadBtn.onclick = () => {
    const link = document.createElement('a');
    link.download = 'floras-booth.png';
    link.href = finalCanvas.toDataURL('image/png');
    link.click();
};