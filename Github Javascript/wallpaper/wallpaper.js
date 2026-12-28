const canvas = document.getElementById("reveal");
const ctx = canvas.getContext("2d");

const zoro = new Image();
zoro.src = "zoro.jpeg";

const radius = 150;
const smoothness = 0.12;
const trailFadeDelay = 500;
const trailFadeDuration = 1100;
const trailSpacing = 24;
const maxTrailSamples = 160;

let mouseX = 0;
let mouseY = 0;
let x = 0;
let y = 0;
let oldX = 0;
let oldY = 0;
let hasPointer = false;
let time = 0;
let lastTrailX = null;
let lastTrailY = null;
const trailSamples = [];

function resize() {
    const dpr = window.devicePixelRatio || 1;

    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resize();
window.addEventListener("resize", resize);

document.addEventListener("pointermove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;

    if (!hasPointer) {
        x = mouseX;
        y = mouseY;
        oldX = x;
        oldY = y;
        hasPointer = true;
    }
});

document.addEventListener("pointerleave", () => {
    hasPointer = false;
    lastTrailX = null;
    lastTrailY = null;
});

function drawFlowingShape(cx, cy, angle, speed, phase) {
    const points = 80;
    const wave = phase;

    ctx.beginPath();

    for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        const wobble =
            Math.sin(a * 3 + wave) * 12 +
            Math.cos(a * 5 - wave) * 8 +
            Math.sin(a * 7 + wave) * 4;
        const stretch = 1 + Math.cos(a - angle) * Math.min(speed / 50, 0.5);
        const r = (radius + wobble) * stretch;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;

        if (i === 0) {
            ctx.moveTo(px, py);
        } else {
            ctx.lineTo(px, py);
        }
    }

    ctx.closePath();
}

function addTrailSamples(now, angle, speed) {
    if (lastTrailX === null || lastTrailY === null) {
        trailSamples.push({ x, y, angle, speed, createdAt: now, phase: time * 0.035 });
        lastTrailX = x;
        lastTrailY = y;
        return;
    }

    const dx = x - lastTrailX;
    const dy = y - lastTrailY;
    const distance = Math.hypot(dx, dy);
    if (distance < trailSpacing) return;

    const sampleCount = Math.min(Math.floor(distance / trailSpacing), 10);
    for (let i = 1; i <= sampleCount; i++) {
        const progress = i / sampleCount;
        trailSamples.push({
            x: lastTrailX + dx * progress,
            y: lastTrailY + dy * progress,
            angle,
            speed,
            createdAt: now,
            phase: time * 0.035
        });
    }

    lastTrailX = x;
    lastTrailY = y;

    if (trailSamples.length > maxTrailSamples) {
        trailSamples.splice(0, trailSamples.length - maxTrailSamples);
    }
}

function drawReveal(cx, cy, angle, speed, alpha, phase, imageX, imageY, imageWidth, imageHeight) {
    ctx.save();
    drawFlowingShape(cx, cy, angle, speed, phase);
    ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.drawImage(zoro, imageX, imageY, imageWidth, imageHeight);
    ctx.restore();
}

function animate(now) {
    requestAnimationFrame(animate);
    time++;

    let speed = 0;
    let angle = 0;

    if (hasPointer) {
        x += (mouseX - x) * smoothness;
        y += (mouseY - y) * smoothness;

        const dx = x - oldX;
        const dy = y - oldY;
        speed = Math.min(Math.hypot(dx, dy), 45);
        angle = Math.atan2(dy, dx);

        oldX = x;
        oldY = y;
        addTrailSamples(now, angle, speed);
    }

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!zoro.complete || !zoro.naturalWidth) return;

    const scale = Math.min(
        window.innerWidth / zoro.naturalWidth,
        window.innerHeight / zoro.naturalHeight
    );
    const width = zoro.naturalWidth * scale;
    const height = zoro.naturalHeight * scale;
    const imageX = (window.innerWidth - width) / 2;
    const imageY = (window.innerHeight - height) / 2;
    const trailLifetime = trailFadeDelay + trailFadeDuration;

    for (let i = trailSamples.length - 1; i >= 0; i--) {
        if (now - trailSamples[i].createdAt >= trailLifetime) {
            trailSamples.splice(i, 1);
        }
    }

    for (const sample of trailSamples) {
        const age = now - sample.createdAt;
        const alpha = age <= trailFadeDelay
            ? 1
            : 1 - (age - trailFadeDelay) / trailFadeDuration;

        drawReveal(
            sample.x,
            sample.y,
            sample.angle,
            sample.speed,
            alpha,
            sample.phase,
            imageX,
            imageY,
            width,
            height
        );
    }

    if (hasPointer) {
        drawReveal(x, y, angle, speed, 1, time * 0.035, imageX, imageY, width, height);
    }
}

zoro.onerror = () => {
    console.error("Could not load zoro.jpeg");
};

requestAnimationFrame(animate);
