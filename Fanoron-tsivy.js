import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Dimensions, Alert, StatusBar } from 'react-native';

const ROWS = 5;
const COLS = 9;
const WHITE = 'W';
const BLACK = 'B';

const generateInitialBoard = () => {
  let b = Array(45).fill(null);
  for (let i = 0; i < 18; i++) b[i] = WHITE;
  for (let i = 27; i < 45; i++) b[i] = BLACK;
  b[18] = WHITE; b[19] = BLACK; b[20] = WHITE; b[21] = BLACK;
  b[22] = null;
  b[23] = WHITE; b[24] = BLACK; b[25] = WHITE; b[26] = BLACK;
  return b;
};

export default function App() {
  const [board, setBoard] = useState(generateInitialBoard());
  const [turn, setTurn] = useState(WHITE);
  const [selected, setSelected] = useState(null);
  const [comboMode, setComboMode] = useState(false);
  const [history, setHistory] = useState([]);
  const [lastDir, setLastDir] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [firstPlayerOfMatch, setFirstPlayerOfMatch] = useState(null);

  // --- LOGIQUE (Identique à l'originale pour la stabilité) ---
  const getCoord = (idx) => ({ r: Math.floor(idx / COLS), c: idx % COLS });
  const isDiagonalAllowed = (idx) => {
    const { r, c } = getCoord(idx);
    return (r + c) % 2 === 0;
  };

  const getNeighbors = (idx) => {
    const { r, c } = getCoord(idx);
    let neighbors = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        if (Math.abs(dr) === 1 && Math.abs(dc) === 1 && !isDiagonalAllowed(idx)) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
          neighbors.push({ index: nr * COLS + nc, dr, dc });
        }
      }
    }
    return neighbors;
  };

  const getCaptures = (from, to, currentBoard, player) => {
    const { r: rF, c: cF } = getCoord(from);
    const { r: rT, c: cT } = getCoord(to);
    const dr = rT - rF;
    const dc = cT - cF;
    const enemy = player === WHITE ? BLACK : WHITE;
    let percussion = [];
    let rP = rT + dr, cP = cT + dc;
    while (rP >= 0 && rP < ROWS && cP >= 0 && cP < COLS && currentBoard[rP * COLS + cP] === enemy) {
      percussion.push(rP * COLS + cP);
      rP += dr; cP += dc;
    }
    let aspiration = [];
    let rA = rF - dr, cA = cF - dc;
    while (rA >= 0 && rA < ROWS && cA >= 0 && cA < COLS && currentBoard[rA * COLS + cA] === enemy) {
      aspiration.push(rA * COLS + cA);
      rA -= dr; cA -= dc;
    }
    return { percussion, aspiration };
  };

  const canAnyPieceCapture = useCallback((player) => {
    for (let i = 0; i < 45; i++) {
      if (board[i] === player) {
        const neighbors = getNeighbors(i);
        for (let n of neighbors) {
          if (board[n.index] === null) {
            const { percussion, aspiration } = getCaptures(i, n.index, board, player);
            if (percussion.length > 0 || aspiration.length > 0) return true;
          }
        }
      }
    }
    return false;
  }, [board]);

  const handlePress = (idx) => {
    if (comboMode) {
      if (idx === selected) return;
      if (board[idx] === null) handleMove(selected, idx);
      return;
    }
    if (board[idx] === turn) {
      setSelected(idx);
    } else if (selected !== null && board[idx] === null) {
      handleMove(selected, idx);
    }
  };

  const handleMove = (from, to) => {
    const neighbors = getNeighbors(from);
    const moveInfo = neighbors.find(n => n.index === to);
    if (!moveInfo) return;
    const { percussion, aspiration } = getCaptures(from, to, board, turn);
    const isCapture = percussion.length > 0 || aspiration.length > 0;
    const mustCapture = canAnyPieceCapture(turn);

    if (mustCapture && !isCapture && !comboMode) {
      Alert.alert("Règle", "Capture obligatoire !");
      return;
    }
    if (comboMode) {
      if (history.includes(to)) return;
      if (moveInfo.dr === lastDir.dr && moveInfo.dc === lastDir.dc) return;
    }

    let newBoard = [...board];
    let toCapture = [];
    if (isCapture) {
      toCapture = percussion.length > 0 ? percussion : aspiration;
      toCapture.forEach(i => newBoard[i] = null);
    }
    newBoard[to] = turn;
    newBoard[from] = null;
    setBoard(newBoard);

    if (isCapture) {
      const newHistory = [...history, from];
      const hasFollowUp = getNeighbors(to).some(n => {
        if (newBoard[n.index] !== null || newHistory.includes(n.index)) return false;
        if (n.dr === moveInfo.dr && n.dc === moveInfo.dc) return false;
        const nextCaps = getCaptures(to, n.index, newBoard, turn);
        return nextCaps.percussion.length > 0 || nextCaps.aspiration.length > 0;
      });
      if (hasFollowUp) {
        setComboMode(true);
        setSelected(to);
        setHistory(newHistory);
        setLastDir({ dr: moveInfo.dr, dc: moveInfo.dc });
      } else {
        endTurn();
      }
    } else {
      endTurn();
    }
  };

  const endTurn = () => {
    setTurn(turn === WHITE ? BLACK : WHITE);
    setSelected(null);
    setComboMode(false);
    setHistory([]);
    setLastDir(null);
  };

  const p1Count = board.filter(x => x === WHITE).length;
  const p2Count = board.filter(x => x === BLACK).length;

  useEffect(() => {
    const whiteCount = board.filter(p => p === WHITE).length;
    const blackCount = board.filter(p => p === BLACK).length;
    if (whiteCount === 22 && blackCount === 22) return;
    if (whiteCount === 0 || blackCount === 0) {
      const winnerName = whiteCount === 0 ? "NOIR" : "BLANC";
      Alert.alert("🏆 FIN DE PARTIE", `Le joueur ${winnerName} remporte la victoire !`, 
      [{ text: "Rejouer", onPress: () => startNextMatch() }]);
    }
  }, [board]);

  const startNextMatch = () => {
    const nextStarter = firstPlayerOfMatch === WHITE ? BLACK : WHITE;
    setBoard(generateInitialBoard());
    setFirstPlayerOfMatch(nextStarter);
    setTurn(nextStarter);
    setComboMode(false);
    setHistory([]);
    setLastDir(null);
  };

  const manualReset = () => {
    setBoard(generateInitialBoard());
    setTurn(firstPlayerOfMatch);
    setComboMode(false);
    setHistory([]);
    setLastDir(null);
  };

  // --- RENDU ---
  if (!gameStarted) {
    return (
      <View style={styles.startScreenContainer}>
        <StatusBar hidden />
        <View style={styles.logoBadge}><Text style={styles.logoSymbol}>✥</Text></View>
        <Text style={styles.startTitle}>FANORON<Text style={{color: '#d4a373'}}>TSIVY</Text></Text>
        <Text style={styles.startSubtitle}>TRADITION & STRATÉGIE</Text>
        <View style={styles.selectionRow}>
          <TouchableOpacity style={styles.whiteChoiceBtn} onPress={() => { setFirstPlayerOfMatch(WHITE); setTurn(WHITE); setGameStarted(true); }}>
            <Text style={styles.whiteBtnText}>IVOIRE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.blackChoiceBtn} onPress={() => { setFirstPlayerOfMatch(BLACK); setTurn(BLACK); setGameStarted(true); }}>
            <Text style={styles.blackBtnText}>ÉBÈNE</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      <View style={styles.boardArea}>
        <View style={styles.boardSurface}>
          <View style={styles.grid}>
            {board.map((cell, i) => {
              const r = Math.floor(i / 9);
              const c = i % 9;
              const isStrong = (r + c) % 2 === 0;
              return (
                <TouchableOpacity key={i} style={styles.cell} onPress={() => handlePress(i)} activeOpacity={1}>
                  <View style={styles.linesLayer}>
                    <View style={styles.lineHorizontal} />
                    <View style={styles.lineVertical} />
                    {isStrong && (
                      <>
                        <View style={[styles.lineDiagonal, { transform: [{ rotate: '45deg' }] }]} />
                        <View style={[styles.lineDiagonal, { transform: [{ rotate: '-45deg' }] }]} />
                      </>
                    )}
                  </View>
                  {cell && (
                    <View style={[
                      styles.pawn,
                      { backgroundColor: cell === WHITE ? '#fdfcf0' : '#121212' },
                      cell === WHITE ? styles.pawnWhiteShadow : styles.pawnBlackShadow,
                      selected === i && styles.selectedPawn
                    ]}>
                        <View style={styles.pawnShine} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.uiArea}>
        <View style={styles.uiCard}>
            <Text style={styles.sideTitle}>STATION</Text>
            <View style={styles.divider} />
            
            <View style={[styles.turnIndicator, { borderColor: turn === WHITE ? '#fdfcf0' : '#121212' }]}>
                <Text style={styles.turnLabel}>TOUR ACTUEL</Text>
                <Text style={[styles.turnValue, { color: turn === WHITE ? '#fdfcf0' : '#fdfcf0' }]}>
                    {turn === WHITE ? "IVOIRE" : "ÉBÈNE"}
                </Text>
            </View>

            <View style={styles.scoreRow}>
                <View style={styles.scoreItem}>
                    <Text style={styles.scoreNum}>{p1Count}</Text>
                    <Text style={styles.scoreLabel}>IVOIRE</Text>
                </View>
                <View style={styles.scoreItem}>
                    <Text style={styles.scoreNum}>{p2Count}</Text>
                    <Text style={styles.scoreLabel}>ÉBÈNE</Text>
                </View>
            </View>

            {comboMode && (
              <TouchableOpacity style={styles.endComboBtn} onPress={endTurn}>
                <Text style={styles.btnText}>VALIDER L'ENCHAÎNEMENT</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.resetBtn} onPress={manualReset}>
              <Text style={styles.resetBtnText}>RÉINITIALISER</Text>
            </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', backgroundColor: '#2b1d12' },
  
  // Écran de démarrage
  startScreenContainer: { flex: 1, backgroundColor: '#2b1d12', justifyContent: 'center', alignItems: 'center' },
  logoBadge: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#3e2723', justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 2, borderColor: '#d4a373' },
  logoSymbol: { color: '#d4a373', fontSize: 40 },
  startTitle: { fontSize: 50, fontWeight: '900', color: '#fff', letterSpacing: 8 },
  startSubtitle: { color: '#d4a373', fontSize: 14, letterSpacing: 4, marginBottom: 50, fontWeight: '300' },
  selectionRow: { flexDirection: 'row' },
  whiteChoiceBtn: { backgroundColor: '#fdfcf0', paddingVertical: 18, paddingHorizontal: 40, borderRadius: 2, marginRight: 20, elevation: 10 },
  blackChoiceBtn: { backgroundColor: '#121212', paddingVertical: 18, paddingHorizontal: 40, borderRadius: 2, elevation: 10, borderWidth: 1, borderColor: '#333' },
  whiteBtnText: { color: '#121212', fontWeight: 'bold', fontSize: 16, letterSpacing: 2 },
  blackBtnText: { color: '#fdfcf0', fontWeight: 'bold', fontSize: 16, letterSpacing: 2 },

  // Plateau
  boardArea: { flex: 2.5, padding: 25, justifyContent: 'center', alignItems: 'center' },
  boardSurface: { 
    width: '100%', 
    aspectRatio: 9/5, 
    backgroundColor: '#d4a373', 
    borderRadius: 4, 
    padding: 10,
    borderWidth: 10,
    borderColor: '#3e2723',
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 15
  },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '11.11%', height: '20%', justifyContent: 'center', alignItems: 'center' },
  linesLayer: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  lineHorizontal: { position: 'absolute', width: '100%', height: 2, backgroundColor: 'rgba(62, 39, 35, 0.6)' },
  lineVertical: { position: 'absolute', height: '100%', width: 2, backgroundColor: 'rgba(62, 39, 35, 0.6)' },
  lineDiagonal: { position: 'absolute', width: '142%', height: 1.5, backgroundColor: 'rgba(62, 39, 35, 0.4)' },

  // Pions
  pawn: { 
    width: '75%', 
    aspectRatio: 1, 
    borderRadius: 50, 
    zIndex: 10, 
    borderWidth: 1, 
    borderColor: 'rgba(0,0,0,0.2)',
    overflow: 'hidden'
  },
  pawnShine: { width: '40%', height: '40%', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, marginLeft: '10%', marginTop: '10%' },
  pawnWhiteShadow: { elevation: 5, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3 },
  pawnBlackShadow: { elevation: 5, shadowColor: '#000', shadowOpacity: 0.8, shadowRadius: 5 },
  selectedPawn: { borderWidth: 4, borderColor: '#00e676', transform: [{ scale: 1.15 }] },

  // UI Sidebar
  uiArea: { flex: 1, padding: 20, justifyContent: 'center' },
  uiCard: { flex: 0.9, backgroundColor: '#3e2723', borderRadius: 15, padding: 20, alignItems: 'center', elevation: 10, borderWidth: 1, borderColor: '#4e342e' },
  sideTitle: { color: '#d4a373', fontSize: 18, fontWeight: '900', letterSpacing: 5 },
  divider: { width: 40, height: 3, backgroundColor: '#d4a373', marginVertical: 15 },
  turnIndicator: { width: '100%', padding: 15, borderLeftWidth: 4, backgroundColor: 'rgba(0,0,0,0.2)', marginBottom: 30 },
  turnLabel: { color: '#8d6e63', fontSize: 10, fontWeight: 'bold', letterSpacing: 2 },
  turnValue: { fontSize: 20, fontWeight: 'bold', marginTop: 5 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginBottom: 40 },
  scoreItem: { alignItems: 'center' },
  scoreNum: { color: '#fff', fontSize: 28, fontWeight: '900' },
  scoreLabel: { color: '#d4a373', fontSize: 10, fontWeight: 'bold', marginTop: 5 },
  endComboBtn: { backgroundColor: '#2e7d32', width: '100%', padding: 15, borderRadius: 5, marginBottom: 10 },
  resetBtn: { marginTop: 'auto', borderBottomWidth: 1, borderBottomColor: '#8d6e63' },
  resetBtnText: { color: '#8d6e63', fontSize: 12, fontWeight: 'bold', letterSpacing: 2 },
  btnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: 12 }
});