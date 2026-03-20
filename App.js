import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions } from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('menu');
  const [screenComponent, setScreenComponent] = useState(null);

  const loadScreen = (screenName) => {
    try {
      // Charge dynamiquement le composant
      const ScreenComponent = require(`./${screenName}`).default;
      setScreenComponent(() => ScreenComponent);
      setCurrentScreen(screenName);
    } catch (error) {
      console.log(`Erreur chargement ${screenName}:`, error);
    }
  };

  const goBackToMenu = () => {
    setCurrentScreen('menu');
    setScreenComponent(null);
  };

  if (currentScreen === 'menu') {
    return (
      <Menu onNavigate={loadScreen} />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBackToMenu} style={styles.backButton}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
      </View>
      
      {screenComponent && <ScreenComponent />}
    </View>
  );
}

function Menu({ onNavigate }) {
  const menuItems = [
    { id: 'Chat', title: '💬 ChatBot', color: '#1976d2' },
    { id: 'Caree', title: '🔢 Grille 3x3', color: '#4CAF50' },
    { id: 'Calendrier', title: '📅 Calendrier', color: '#2196F3' },
    { id: 'Certificat', title: '🏆 Certificat', color: '#FF9800' },
  ];

  return (
    <View style={styles.menuContainer}>
      <Text style={styles.title}>🚀 Dashboard</Text>
      
      <View style={styles.menuGrid}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.menuButton, { backgroundColor: item.color }]}
            onPress={() => onNavigate(item.id)}
          >
            <Text style={styles.menuButtonText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  menuContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 50,
    textAlign: 'center',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 25,
  },
  menuButton: {
    width: 170,
    height: 170,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  menuButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  header: {
    height: 60,
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  backText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2196F3',
  },
});
