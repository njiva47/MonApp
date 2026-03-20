import React, { useState, useEffect } from "react";
import {
  View, Text, Pressable, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Dimensions
} from "react-native";
import Svg, { Polygon, Line } from "react-native-svg";

const { width } = Dimensions.get('window');
const EMPTY = 0;
const P1 = 1; 
const P2 = 2; 
const CELL_SIZE = 34; // Légèrement agrandi pour le confort

export default function ChemistryGame() {
  const [size, setSize] = useState(32);
  const [grid, setGrid] = useState(null);
  const [player, setPlayer] = useState(P1);
  const [isAiMode, setIsAiMode] = useState(null);
  const [territories, setTerritories] = useState([]);
  const [capturedSet, setCapturedSet] = useState(new Set());
  const [score, setScore] = useState({ p1: 0, p2: 0 });

  const initGame = (modeIA) => {
    setGrid(Array.from({ length: 32 }, () => Array(32).fill(EMPTY)));
    setIsAiMode(modeIA);
    setScore({ p1: 0, p2: 0 });
    setTerritories([]);
    setCapturedSet(new Set());
    setPlayer(P1);
  };

  useEffect(() => {
    if (isAiMode && player === P2) {
      const timer = setTimeout(makeAiMove, 600);
      return () => clearTimeout(timer);
    }
  }, [player, isAiMode]);

  const makeAiMove = () => {
    let availableMoves = [];
    grid.forEach((row, y) => row.forEach((cell, x) => {
      if (cell === EMPTY) availableMoves.push({ x, y });
    }));
    if (availableMoves.length > 0) {
      const move = availableMoves[Math.floor(Math.random() * availableMoves.length)];
      handlePress(move.x, move.y);
    }
  };

  const handlePress = (x, y) => {
    if (!grid || grid[y][x] !== EMPTY) return;

    const newGrid = grid.map(r => [...r]);
    newGrid[y][x] = player;

    const captureResult = detectCapture(newGrid, x, y, player, capturedSet);
    
    if (captureResult.newlyCapturedPoints.length > 0) {
      setTerritories(prev => [...prev, { points: captureResult.cycle, owner: player }]);
      const newCapturedSet = new Set(capturedSet);
      captureResult.newlyCapturedPoints.forEach(ptKey => newCapturedSet.add(ptKey));
      setCapturedSet(newCapturedSet);

      setScore(s => ({
        ...s,
        [player === P1 ? 'p1' : 'p2']: s[player === P1 ? 'p1' : 'p2'] + captureResult.newlyCapturedPoints.length
      }));
    }

    setGrid(newGrid);
    setPlayer(player === P1 ? P2 : P1);
  };

  if (isAiMode === null) {
    return (
      <View style={styles.menuContainer}>
        <View style={styles.logoCircle}>
            <Text style={styles.menuTitle}>LABO</Text>
            <Text style={[styles.menuTitle, { color: '#60a5fa', marginTop: -10 }]}>REACTION</Text>
        </View>
        
        <View style={styles.buttonWrapper}>
            <TouchableOpacity style={[styles.menuBtn, styles.btnP1]} onPress={() => initGame(false)}>
              <Text style={styles.menuBtnText}>DUEL LOCAL</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.menuBtn, styles.btnP2]} onPress={() => initGame(true)}>
              <Text style={styles.menuBtnText}>DÉFI I.A.</Text>
            </TouchableOpacity>
        </View>
        <Text style={styles.footerText}>Version 2.0 • Système de Capture Stable</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.scoreBoard}>
          <View style={[styles.playerInfo, player === P1 && styles.activeP1Border]}>
            <Text style={styles.playerLabel}>JOUEUR 1</Text>
            <Text style={styles.scoreValue}>{score.p1}</Text>
          </View>

          <TouchableOpacity style={styles.exitBtn} onPress={() => setIsAiMode(null)}>
            <Text style={styles.exitIcon}>×</Text>
          </TouchableOpacity>

          <View style={[styles.playerInfo, player === P2 && styles.activeP2Border]}>
            <Text style={[styles.playerLabel, {textAlign: 'right'}]}>{isAiMode ? "I.A." : "JOUEUR 2"}</Text>
            <Text style={[styles.scoreValue, {textAlign: 'right'}]}>{score.p2}</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal bounces={false}>
        <ScrollView bounces={false}>
          <View style={{ width: size * CELL_SIZE, height: size * CELL_SIZE, backgroundColor: '#020617' }}>
            <Svg style={StyleSheet.absoluteFill}>
              {/* Grille de fond subtile */}
              {Array.from({ length: size }).map((_, i) => (
                <React.Fragment key={i}>
                  <Line x1={i * CELL_SIZE + CELL_SIZE/2} y1="0" x2={i * CELL_SIZE + CELL_SIZE/2} y2="100%" stroke="#1e293b" strokeWidth="0.5" />
                  <Line x1="0" y1={i * CELL_SIZE + CELL_SIZE/2} x2="100%" y2={i * CELL_SIZE + CELL_SIZE/2} stroke="#1e293b" strokeWidth="0.5" />
                </React.Fragment>
              ))}
              
              {territories.map((t, i) => (
                <Polygon
                  key={i}
                  points={t.points.map(p => `${p.x * CELL_SIZE + CELL_SIZE/2},${p.y * CELL_SIZE + CELL_SIZE/2}`).join(" ")}
                  fill={t.owner === P1 ? "rgba(34, 211, 238, 0.15)" : "rgba(244, 63, 94, 0.15)"}
                  stroke={t.owner === P1 ? "#22d3ee" : "#f43f5e"}
                  strokeWidth="2"
                  strokeDasharray="4,2"
                />
              ))}
            </Svg>

            {grid && grid.map((row, y) => (
              <View key={y} style={styles.row}>
                {row.map((cell, x) => (
                  <Pressable key={x} onPress={() => handlePress(x, y)} style={styles.cell}>
                    {cell !== EMPTY && (
                      <View style={[
                        styles.dot, 
                        cell === P1 ? styles.dotP1 : styles.dotP2,
                        cell === P1 ? styles.shadowP1 : styles.shadowP2
                      ]} />
                    )}
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

// --- LOGIQUE (Identique à l'originale pour préserver la stabilité) ---
function detectCapture(grid, startX, startY, player, alreadyCaptured) {
  const opponent = player === P1 ? P2 : P1;
  function findCycle(x, y, px, py, path) {
    const key = `${x},${y}`;
    const idx = path.findIndex(p => p.x === x && p.y === y);
    if (idx !== -1) return path.slice(idx);
    const neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (const [dx, dy] of neighbors) {
      const nx = x + dx, ny = y + dy;
      if (nx === px && ny === py) continue;
      if (grid[ny]?.[nx] === player) {
        const cycle = findCycle(nx, ny, x, y, [...path, { x, y }]);
        if (cycle) return cycle;
      }
    }
    return null;
  }
  const cycle = findCycle(startX, startY, -1, -1, []);
  if (!cycle) return { newlyCapturedPoints: [] };
  let newlyCaptured = [];
  grid.forEach((row, y) => row.forEach((cell, x) => {
    if (cell === opponent) {
      const ptKey = `${x},${y}`;
      if (!alreadyCaptured.has(ptKey)) {
        if (isPointInPoly({ x, y }, cycle)) {
          newlyCaptured.push(ptKey);
        }
      }
    }
  }));
  return { cycle, newlyCapturedPoints: newlyCaptured };
}

function isPointInPoly(point, polygon) {
  let x = point.x, y = point.y;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    let xi = polygon[i].x, yi = polygon[i].y;
    let xj = polygon[j].x, yj = polygon[j].y;
    let intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  
  // Menu Design
  menuContainer: { flex: 1, backgroundColor: "#020617", justifyContent: "space-around", alignItems: "center", paddingVertical: 50 },
  logoCircle: { width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: '#1e293b', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  menuTitle: { fontSize: 32, fontWeight: "900", color: "#f8fafc", letterSpacing: 4 },
  buttonWrapper: { width: '100%', alignItems: 'center' },
  menuBtn: { width: '85%', padding: 22, borderRadius: 20, marginBottom: 20, alignItems: "center", justifyContent: 'center', elevation: 5 },
  btnP1: { backgroundColor: '#0ea5e9' },
  btnP2: { backgroundColor: '#e11d48' },
  menuBtnText: { color: "white", fontWeight: "900", letterSpacing: 2, fontSize: 16 },
  footerText: { color: '#475569', fontSize: 12, letterSpacing: 1 },

  // Header & Scores
  header: { paddingHorizontal: 20, paddingVertical: 15, backgroundColor: "#020617", borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  scoreBoard: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  playerInfo: { flex: 1, paddingVertical: 10 },
  activeP1Border: { borderBottomWidth: 3, borderBottomColor: '#22d3ee' },
  activeP2Border: { borderBottomWidth: 3, borderBottomColor: '#f43f5e' },
  playerLabel: { color: "#64748b", fontSize: 10, fontWeight: "bold", letterSpacing: 1, marginBottom: 4 },
  scoreValue: { color: "white", fontSize: 24, fontWeight: "900" },
  exitBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center', marginHorizontal: 15 },
  exitIcon: { color: '#94a3b8', fontSize: 24, fontWeight: 'bold' },

  // Grid
  row: { flexDirection: "row" },
  cell: { width: CELL_SIZE, height: CELL_SIZE, justifyContent: "center", alignItems: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, zIndex: 10 },
  dotP1: { backgroundColor: "#22d3ee" },
  dotP2: { backgroundColor: "#f43f5e" },
  
  // Glow Effects (Shadows)
  shadowP1: {
    shadowColor: "#22d3ee",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 5,
  },
  shadowP2: {
    shadowColor: "#f43f5e",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 5,
  }
});