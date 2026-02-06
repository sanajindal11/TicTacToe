import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Trophy, Users, Hash, RefreshCcw } from 'lucide-react';

// Connect to the Node server we built earlier
const socket = io('http://localhost:3000');

const TicTacToe = () => {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [room, setRoom] = useState(null);
  const [symbol, setSymbol] = useState(null); // 'X' or 'O'
  const [status, setStatus] = useState('connecting'); // 'waiting', 'playing', 'winner', 'draw'

  useEffect(() => {
    socket.on('waiting', () => setStatus('waiting'));

    socket.on('game_start', (data) => {
      setRoom(data.room);
      setSymbol(data.symbol[socket.id]);
      setIsMyTurn(data.symbol[socket.id] === 'X'); // X always goes first
      setStatus('playing');
    });

    socket.on('move_made', (data) => {
      updateBoard(data.index, data.symbol);
      setIsMyTurn(true);
    });

    return () => socket.off();
  }, [board]);

  const updateBoard = (index, sign) => {
    const newBoard = [...board];
    newBoard[index] = sign;
    setBoard(newBoard);
    checkWinner(newBoard);
  };

  const handleCellClick = (index) => {
    if (!isMyTurn || board[index] || status !== 'playing') return;

    updateBoard(index, symbol);
    setIsMyTurn(false);

    // Emit to server
    socket.emit('make_move', { room, index, symbol });
  };

  const checkWinner = (tiles) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let line of lines) {
      const [a, b, c] = line;
      if (tiles[a] && tiles[a] === tiles[b] && tiles[a] === tiles[c]) {
        setStatus(tiles[a] === symbol ? 'winner' : 'loser');
        return;
      }
    }
    if (!tiles.includes(null)) setStatus('draw');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center font-sans">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-black tracking-tighter mb-2 flex items-center gap-2">
          <Hash className="text-cyan-400" /> VIBE-TAC-TOE
        </h1>
        <p className="text-slate-400 uppercase tracking-widest text-xs">Multiplayer Edition</p>
      </div>

      {status === 'waiting' ? (
        <div className="animate-pulse flex flex-col items-center gap-4">
          <Users size={48} className="text-cyan-400" />
          <p>Looking for a worthy opponent...</p>
        </div>
      ) : (
        <div className="relative">
          {/* Status Overlay */}
          {(status === 'winner' || status === 'loser' || status === 'draw') && (
            <div className="absolute inset-0 z-10 bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center rounded-xl border border-white/10">
              <Trophy className={status === 'winner' ? "text-yellow-400 mb-2" : "text-slate-400 mb-2"} size={48} />
              <h2 className="text-2xl font-bold italic">
                {status === 'winner' ? 'VICTORY' : status === 'loser' ? 'DEFEATED' : 'STALEMATE'}
              </h2>
              <button onClick={() => window.location.reload()} className="mt-4 flex items-center gap-2 bg-white text-black px-4 py-2 rounded-full font-bold hover:bg-cyan-400 transition-colors">
                <RefreshCcw size={16} /> REMATCH
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 bg-white/5 p-3 rounded-2xl border border-white/10 shadow-2xl">
            {board.map((cell, i) => (
              <button
                key={i}
                onClick={() => handleCellClick(i)}
                className={`w-24 h-24 rounded-xl flex items-center justify-center text-4xl font-black transition-all
                  ${!cell && isMyTurn ? 'hover:bg-white/10 cursor-pointer' : 'cursor-default'}
                  ${cell === 'X' ? 'text-cyan-400' : 'text-pink-500'}
                  bg-slate-800/50 shadow-inner`}
              >
                {cell}
              </button>
            ))}
          </div>

          <div className="mt-6 flex justify-between items-center px-2">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase">You Are</span>
              <span className={`font-bold ${symbol === 'X' ? 'text-cyan-400' : 'text-pink-500'}`}>{symbol || '?'}</span>
            </div>
            <div className={`px-4 py-1 rounded-full text-xs font-bold transition-all ${isMyTurn ? 'bg-cyan-500 text-black animate-bounce' : 'bg-slate-700 text-slate-400'}`}>
              {isMyTurn ? "YOUR TURN" : "OPPONENT'S TURN"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicTacToe;