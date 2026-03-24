import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BookingsProvider } from './context/BookingsContext';
import HomeScreen from './screens/HomeScreen';
import BookingScreen from './screens/BookingScreen';
import AppointmentsScreen from './screens/AppointmentsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <BookingsProvider>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: '#0A0A0A' },
              headerTintColor: '#D4AF37',
              headerShadowVisible: false,
              contentStyle: { backgroundColor: '#0A0A0A' },
            }}
          >
            <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'IFCDC Barbers' }} />
            <Stack.Screen name="Booking" component={BookingScreen} options={{ title: 'Book Appointment' }} />
            <Stack.Screen name="Appointments" component={AppointmentsScreen} options={{ title: 'My Appointments' }} />
          </Stack.Navigator>
          <StatusBar style="light" />
        </NavigationContainer>
      </BookingsProvider>
    </SafeAreaProvider>
  );
}
