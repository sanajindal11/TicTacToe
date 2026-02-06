import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { Trophy, Users, Hash, RefreshCcw, Zap, Circle, X } from 'lucide-react';

const socket = io('http://localhost:3000');

const App = () => {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [room, setRoom] = useState(null);
  const [symbol, setSymbol] = useState(null); 
  const [status, setStatus] = useState('connecting'); 

  const checkWinner = (tiles) => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (let line of lines) {
      const [a, b, c] = line;
      if (tiles[a] && tiles[a] === tiles[b] && tiles[a] === tiles[c]) return tiles[a];
    }
    return tiles.includes(null) ? null : 'draw';
  };

  const processMove = useCallback((index, playerSymbol) => {
    setBoard((prev) => {
      const newBoard = [...prev];
      newBoard[index] = playerSymbol;
      
      const result = checkWinner(newBoard);
      if (result === 'draw') setStatus('draw');
      else if (result) setStatus(result === symbol ? 'winner' : 'loser');
      
      return newBoard;
    });
  }, [symbol]);

  useEffect(() => {
    socket.on('waiting', () => setStatus('waiting'));
    
    socket.on('game_start', (data) => {
      setRoom(data.room);
      const mySymbol = data.symbol[socket.id];
      setSymbol(mySymbol);
      setIsMyTurn(mySymbol === 'X'); 
      setStatus('playing');
    });

    socket.on('move_made', (data) => {
      processMove(data.index, data.symbol);
      setIsMyTurn(true);
    });

    return () => {
      socket.off('waiting');
      socket.off('game_start');
      socket.off('move_made');
    };
  }, [processMove, symbol]);

  const handleCellClick = (index) => {
    if (!isMyTurn || board[index] || status !== 'playing') return;
    
    // Immediate local update so it feels responsive
    processMove(index, symbol);
    setIsMyTurn(false);
    socket.emit('make_move', { room, index, symbol });
  };

  return (
    <div className="relative min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center font-sans overflow-hidden">
      
      {/* Background Aesthetic Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-500/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />

      <div className="z-10 flex flex-col items-center w-full max-w-md px-6">
        <header className="mb-10 text-center">
          <h1 className="text-6xl font-black tracking-tighter italic bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent uppercase">
            Tic-Tac-Toe
          </h1>
          <p className="text-cyan-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2">
            Real-time Multiplayer
          </p>
        </header>

        {status === 'waiting' || status === 'connecting' ? (
          <div className="bg-white/5 backdrop-blur-xl p-12 rounded-[2.5rem] border border-white/10 shadow-2xl flex flex-col items-center gap-6 w-full text-center">
            <Users size={60} className="text-cyan-400 animate-pulse" />
            <p className="text-lg font-medium text-cyan-100">
              {status === 'connecting' ? 'Connecting...' : 'Finding Opponent...'}
            </p>
          </div>
        ) : (
          <main className="w-full">
            <div className="relative group">
              {/* Winner/Draw Overlay */}
              {['winner', 'loser', 'draw'].includes(status) && (
                <div className="absolute inset-[-8px] z-20 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center rounded-[2rem] border border-white/20 shadow-2xl">
                  <Trophy className={`w-16 h-16 mb-4 ${status === 'winner' ? 'text-yellow-400' : 'text-slate-500'}`} />
                  <h2 className="text-4xl font-black uppercase italic">
                    {status === 'winner' ? 'You Win' : status === 'loser' ? 'You Lose' : 'Draw'}
                  </h2>
                  <button 
                    onClick={() => window.location.reload()} 
                    className="mt-8 flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-black uppercase hover:bg-cyan-400 transition-all"
                  >
                    <RefreshCcw size={18} /> Play Again
                  </button>
                </div>
              )}

              {/* The Grid */}
              <div className="grid grid-cols-3 gap-4 bg-white/5 p-4 rounded-[2rem] border border-white/10 shadow-2xl">
                {board.map((cell, i) => (
                  <button
                    key={i}
                    onClick={() => handleCellClick(i)}
                    className={`relative w-24 h-24 rounded-2xl flex items-center justify-center transition-all duration-200
                      ${!cell && isMyTurn ? 'hover:bg-white/10 cursor-pointer shadow-inner' : 'cursor-default'}
                      bg-slate-900/50 border border-white/5 shadow-xl
                    `}
                  >
                    {cell === 'X' && (
                      <X size={48} className="text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]" strokeWidth={3} />
                    )}
                    {cell === 'O' && (
                      <Circle size={40} className="text-pink-500 drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]" strokeWidth={3} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Bar */}
            <div className="mt-8 flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/10">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Playing As</span>
                <span className={`text-2xl font-black ${symbol === 'X' ? 'text-cyan-400' : 'text-pink-500'}`}>{symbol}</span>
              </div>
              
              <div className={`flex items-center gap-2 px-6 py-2 rounded-xl border transition-all duration-500 ${isMyTurn ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]' : 'bg-slate-800 text-slate-500 border-transparent'}`}>
                {isMyTurn && <Zap size={14} className="animate-pulse" />}
                <span className="text-xs font-black uppercase">
                  {isMyTurn ? 'Your Turn' : "Opponent's Turn"}
                </span>
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default App;