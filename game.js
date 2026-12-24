(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const levelSelect = document.getElementById("level");
  const timerEl = document.getElementById("timer");
  const progressEl = document.getElementById("progress");
  const weatherEl = document.getElementById("weather");
  const messageEl = document.getElementById("message");
  const restartBtn = document.getElementById("restart");

  const W = canvas.width, H = canvas.height;
  const columnsX = [260, 480, 700];
  const railY = 300;
  const beadRadius = 17;
  let level = 1, beads = [], targets = [7, 8, 6], timeLeft = 90;
  let startedAt = 0, lastTick = 0, gustAt = 0, gustUntil = 0;
  let dragging = null, won = false, locked = false, gustMessageShown = false;

  // Each bead has a value and a column. Players slide beads horizontally along the tether rail.
  const layouts = {
    1: { targets:[7,8,6], beads:[2,3,1,4,2,3,2,3,1], time:90 },
    2: { targets:[9,8,10], beads:[4,2,3,5,1,2,3,4,3,2,1], time:105 }
  };

  function reset() {
    level = Number(levelSelect.value);
    const cfg = layouts[level];
    targets = [...cfg.targets];
    beads = cfg.beads.map((value, i) => ({
      id:i, value, col:i % 3, x:columnsX[i % 3] + ((Math.floor(i/3)%2) ? 28 : -28),
      y:railY + (Math.floor(i/3)-1)*58, homeY:railY + (Math.floor(i/3)-1)*58,
      drift:0
    }));
    // Seed the board with an intentionally mixed distribution.
    if (level === 1) {
      beads.forEach((b,i) => b.col = [0,1,2,0,1,2,0,1,2][i]);
    } else {
      beads.forEach((b,i) => b.col = [0,1,2,0,1,2,0,1,2,0,1][i]);
    }
    timeLeft = cfg.time; startedAt = performance.now(); lastTick = startedAt;
    gustAt = startedAt + 7000; gustUntil = 0; dragging = null;
    won = false; locked = false; gustMessageShown = false;
    messageEl.className = "message";
    messageEl.textContent = "Balance the three columns to unlock the ledger.";
    updateHud(); draw();
  }

  function sums() {
    const result = [0,0,0];
    beads.forEach(b => result[b.col] += b.value);
    return result;
  }
  function updateHud() {
    const s = sums();
    const count = s.filter((v,i) => v === targets[i]).length;
    progressEl.textContent = `${count} / 3`;
    timerEl.textContent = `${Math.ceil(timeLeft)}s`;
    weatherEl.textContent = level === 1 ? "CALM" : (performance.now() < gustUntil ? "WIND GUST" : "BREEZY");
    if (count === 3 && !won) finish(true);
  }
  function finish(success) {
    won = success; locked = true;
    messageEl.className = success ? "message success" : "message";
    messageEl.textContent = success ? "Ledger unlocked! All column sums are balanced. Great work!" : "The ledger locked. Restart and try another arrangement.";
  }

  function roundedRect(x,y,w,h,r,fill,stroke) {
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=2; ctx.stroke(); }
  }
  function drawBackground() {
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#173e59"); g.addColorStop(1,"#091b2b");
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    // distant cloud-whale silhouettes
    ctx.globalAlpha=.16; ctx.fillStyle="#9bd8e7";
    for (let i=0;i<5;i++) {
      const x=70+i*205, y=80+(i%2)*35;
      ctx.beginPath(); ctx.ellipse(x,y,65,19,0,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x+55,y); ctx.lineTo(x+88,y-14); ctx.lineTo(x+78,y+12); ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.fillStyle="#d4edf4"; ctx.font="bold 12px system-ui";
    ctx.fillText("WINCH-TETHER LEDGER", 34, 34);
    ctx.fillStyle="#8bb0c6"; ctx.font="11px system-ui";
    ctx.fillText("CLOUD DOCK 07  •  CARGO BALANCE CONTROL", 34, 52);
  }
  function draw() {
    drawBackground();
    // Dock platform and column bays
    roundedRect(95,125,770,330,18,"#102c41","#37627c");
    columnsX.forEach((x,i) => {
      roundedRect(x-82,155,164,255,14,"#0b2235","#31566e");
      ctx.fillStyle="#8fb6ca"; ctx.font="bold 12px system-ui"; ctx.textAlign="center";
      ctx.fillText(`COLUMN ${i+1}`,x,184);
      ctx.fillStyle="#f5d88a"; ctx.font="bold 26px system-ui";
      ctx.fillText(String(targets[i]),x,222);
      ctx.fillStyle="#83a6ba"; ctx.font="10px system-ui";
      ctx.fillText("TARGET SUM",x,239);
      const current=sums()[i];
      ctx.fillStyle=current===targets[i]?"#83edbc":"#d8eaf2";
      ctx.font="bold 18px system-ui"; ctx.fillText(`Σ ${current}`,x,386);
    });
    // Tether rail
    ctx.strokeStyle="#d2b77a"; ctx.lineWidth=8; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(150,railY); ctx.lineTo(810,railY); ctx.stroke();
    ctx.strokeStyle="#6c8797"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(150,railY+7); ctx.lineTo(810,railY+7); ctx.stroke();
    beads.forEach(b => {
      const x=columnsX[b.col]+(b.x-columnsX[b.col]);
      ctx.strokeStyle="#b7c9d2"; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(x,b.y-20); ctx.lineTo(x,b.y+20); ctx.stroke();
      ctx.beginPath(); ctx.arc(x,b.y,beadRadius,0,Math.PI*2);
      ctx.fillStyle=dragging===b?"#fff0b0":"#edb85f"; ctx.fill();
      ctx.strokeStyle="#704a27"; ctx.lineWidth=3; ctx.stroke();
      ctx.fillStyle="#332719"; ctx.font="bold 14px system-ui"; ctx.textAlign="center";
      ctx.fillText(String(b.value),x,b.y+5);
    });
    if (level===2 && performance.now()<gustUntil) {
      ctx.fillStyle="#a8e8f2"; ctx.font="bold 15px system-ui"; ctx.textAlign="center";
      ctx.fillText("WIND GUST — BEADS DRIFTING!",W/2,485);
      for(let i=0;i<8;i++) {
        const x=(performance.now()/5+i*137)%W;
        ctx.strokeStyle="#b8e9f2"; ctx.globalAlpha=.45;
        ctx.beginPath(); ctx.moveTo(x,105+i%3*24); ctx.lineTo(x+35,96+i%3*24); ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    ctx.textAlign="left";
  }

  function pointerPos(e) {
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height};
  }
  canvas.addEventListener("pointerdown", e => {
    if (locked) return;
    const p=pointerPos(e);
    dragging=beads.slice().reverse().find(b=>Math.hypot(p.x-(columnsX[b.col]+(b.x-columnsX[b.col])),p.y-b.y)<beadRadius+8) || null;
    if(dragging) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if(!dragging || locked) return;
    const p=pointerPos(e);
    // Horizontal slide is constrained to the three marked column lanes.
    const nearest=columnsX.reduce((best,x,i)=>Math.abs(x-p.x)<Math.abs(columnsX[best]-p.x)?i:best,0);
    dragging.col=nearest;
    dragging.x=columnsX[nearest]+Math.max(-45,Math.min(45,p.x-columnsX[nearest]));
    dragging.y=Math.max(255,Math.min(350,p.y));
    draw(); updateHud();
  });
  function release() { if(dragging){ dragging.y=dragging.homeY; dragging.x=columnsX[dragging.col]; dragging=null; draw(); updateHud(); } }
  canvas.addEventListener("pointerup",release);
  canvas.addEventListener("pointercancel",release);

  function tick(now) {
    if(!locked) {
      const dt=Math.min((now-lastTick)/1000,.1); lastTick=now;
      timeLeft-=dt;
      if(level===2) {
        if(now>=gustAt) { gustUntil=now+2400; gustAt=now+8500; gustMessageShown=false; }
        if(now<gustUntil) {
          beads.forEach((b,i)=> {
            if(dragging!==b) {
              b.drift += (i%2===0?1:-1)*dt*12;
              if(Math.abs(b.drift)>16) { b.col=Math.max(0,Math.min(2,b.col+(b.drift>0?1:-1))); b.drift=0; }
            }
          });
          if(!gustMessageShown) { messageEl.textContent="A gust is crossing the docks — watch the beads!"; gustMessageShown=true; }
        } else if(messageEl.textContent.startsWith("A gust")) {
          messageEl.textContent="Gust passed. Keep balancing the column sums.";
        }
      }
      if(timeLeft<=0) { timeLeft=0; finish(false); }
      updateHud(); draw();
    }
    requestAnimationFrame(tick);
  }
  restartBtn.addEventListener("click",reset);
  levelSelect.addEventListener("change",reset);
  reset();
  requestAnimationFrame(tick);
})();