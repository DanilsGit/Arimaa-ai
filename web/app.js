const board = document.querySelector('#board'), status = document.querySelector('#status'), steps = document.querySelector('#steps');
const dialog = document.querySelector('#instructions'); let id, busy = false, current = null;
const pieces = ['', 'r0', 'ca0', 'd0', 'h0', 'c0', 'e0', 'r1', 'ca1', 'd1', 'h1', 'c1', 'e1'];
async function request(path, data) { const response = await fetch(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data || {})}); if (!response.ok) { const error = await response.json(); throw new Error(error.detail || 'Connection error'); } return response.json(); }
function render(game) { current = game; board.replaceChildren(); game.board.forEach((row,r)=>row.forEach((piece,c)=>{ const cell=document.createElement('button'); cell.className='cell'; const mark=game.highlights[r][c]; if(mark) cell.classList.add(mark===4?'attack':'highlight'); const trap=(r===2||r===5)&&(c===2||c===5); cell.style.backgroundImage=`url('assets/${trap?'trampa.jpg':(r+c)%2?'celdaimpar.jpg':'celdapar.jpg'}')`; cell.setAttribute('aria-label',`Row ${r+1}, column ${c+1}${piece?', piece '+piece:''}`); if(piece){const img=document.createElement('img'); img.src=`assets/pieces/${pieces[piece]}.png`; img.alt=''; cell.append(img)} cell.onclick=()=>action('click',{row:r,col:c}); board.append(cell); })); status.textContent=game.winner ? (game.winner==='Player 1'?'You won!':'The AI won the game') : game.turn==='ai'?'The AI is thinking...':'Your turn - gold'; steps.textContent=game.winner || game.turn==='ai'?'':`${game.moves} steps remaining`; }
async function animateEvents(events) {
  const emptyHighlights = Array.from({length:8},()=>Array(8).fill(0));
  for (const event of events) {
    status.textContent = event.actor === 'ai' ? 'The AI is playing...' : 'Your move...';
    const source = board.children[event.from[0]*8+event.from[1]];
    const destination = board.children[event.to[0]*8+event.to[1]];
    const piece = source?.querySelector('img');
    if (piece && destination) {
      const a=source.getBoundingClientRect(), b=destination.getBoundingClientRect();
      source.style.zIndex='3';
      const animation=piece.animate([{transform:'translate(0,0)'},{transform:`translate(${b.left-a.left}px, ${b.top-a.top}px)`}],{duration:260,easing:'ease-in-out',fill:'forwards'});
      await animation.finished;
    }
    render({...current, board:event.board, highlights:emptyHighlights, winner:null});
  }
}
function showThought(notice) {
  document.querySelector('.thought')?.remove();
  const cell = board.children[notice.cell[0]*8+notice.cell[1]];
  if (!cell) return;
  const rect = cell.getBoundingClientRect();
  const bubble = document.createElement('div');
  bubble.className = 'thought'; bubble.textContent = notice.message;
  bubble.setAttribute('role', 'status'); document.body.append(bubble);
  const x = Math.max(8, Math.min(window.innerWidth - bubble.offsetWidth - 8, rect.left + rect.width/2 - bubble.offsetWidth/2));
  bubble.style.left = `${x}px`; bubble.style.top = `${Math.max(8, rect.top - bubble.offsetHeight - 12)}px`;
  setTimeout(() => bubble.remove(), 2400);
}
async function action(endpoint,data) {
  if (busy || !id) return;
  busy=true;
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  try {
    const path = endpoint === 'pass' && current?.turn === 'ai' ? 'ai' : endpoint;
    let result = await request(`api/games/${id}/${path}`,data);
    await animateEvents(result.events || []);
    render(result);
    if (result.notice) showThought(result.notice);
    if (result.turn === 'ai' && !result.winner && path !== 'ai') {
      status.textContent = 'The AI is thinking...';
      // Allow the browser to paint the player's final position before requesting the AI.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      result = await request(`api/games/${id}/ai`);
      await animateEvents(result.events || []);
      render(result);
    }
  } catch(e) {
    status.textContent = current?.turn === 'ai' ? 'AI turn failed. Press Pass turn to retry.' : e.message;
  } finally {
    busy=false;
    document.querySelectorAll('button').forEach(b=>b.disabled=false);
  }
}
async function start(){if(busy)return; busy=true; status.textContent='Preparing game...'; try{const game=await request('api/games');id=game.id;render(game)}catch(e){status.textContent=e.message}finally{busy=false}}
document.querySelector('#pass').onclick=()=>action('pass');document.querySelector('#new').onclick=start;document.querySelector('#help').onclick=()=>dialog.showModal(); dialog.showModal(); start();
