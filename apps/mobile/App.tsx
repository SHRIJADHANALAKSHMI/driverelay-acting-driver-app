import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import {
  CustomerHomeScreen, CustomerVehiclesScreen, CustomerBookScreen,
  CustomerTripsScreen, CustomerProfileScreen,
} from './src/screens/customer/CustomerScreens';
import {
  DriverHomeScreen, DriverRequestsScreen, DriverTripScreen,
  DriverHistoryScreen, DriverProfileScreen,
} from './src/screens/driver/DriverScreens';
import { ActiveTripScreen } from './src/screens/main/ActiveTripScreen';
import { InspectionCameraScreen } from './src/screens/main/InspectionCameraScreen';
import { InspectionScreen } from './src/screens/main/InspectionScreen';

const Stack = createNativeStackNavigator();

function RoleTabs({ role }: { role: string }) {
  const [tab, setTab] = useState<string>('Home');
  const { signOut } = useAuth();

  const common = {
    onTabSelect: setTab,
    onLogout: () => { signOut(); },
  };

  if (role === 'DRIVER') {
    return (
      <>
        {tab === 'Home'     && <DriverHomeScreen     activeTab={tab as any} {...common} />}
        {tab === 'Requests' && <DriverRequestsScreen activeTab={tab as any} {...common} />}
        {tab === 'Trip'     && <DriverTripScreen     activeTab={tab as any} {...common} />}
        {tab === 'History'  && <DriverHistoryScreen  activeTab={tab as any} {...common} />}
        {tab === 'Profile'  && <DriverProfileScreen  activeTab={tab as any} {...common} />}
      </>
    );
  }

  return (
    <>
      {tab === 'Home'     && <CustomerHomeScreen     activeTab={tab as any} {...common} />}
      {tab === 'Vehicles' && <CustomerVehiclesScreen activeTab={tab as any} {...common} />}
      {tab === 'Book'     && <CustomerBookScreen     activeTab={tab as any} {...common} />}
      {tab === 'Trips'    && <CustomerTripsScreen    activeTab={tab as any} {...common} />}
      {tab === 'Profile'  && <CustomerProfileScreen  activeTab={tab as any} {...common} />}
    </>
  );
}

function RootNavigator() {
  const { user, isLoading } = useAuth();
  const [initialRoute, setInitialRoute] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        setInitialRoute(
          user.roles.includes('DRIVER')   ? 'DriverTabs'   :
          user.roles.includes('CUSTOMER') ? 'CustomerTabs' : 'Login'
        );
      } else {
        setInitialRoute('Login');
      }
    }
  }, [isLoading, user]);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF8F4' }}>
        <ActivityIndicator size="large" color="#A73A05" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login"         component={LoginScreen} />
        <Stack.Screen name="CustomerTabs">{() => <RoleTabs role="CUSTOMER" />}</Stack.Screen>
        <Stack.Screen name="DriverTabs">{() => <RoleTabs role="DRIVER" />}</Stack.Screen>
        <Stack.Screen name="ActiveTrip"   component={ActiveTripScreen} />
        <Stack.Screen name="InspectionCamera" component={InspectionCameraScreen} />
        <Stack.Screen name="Inspection"   component={InspectionScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF8F4' }}>
        <ActivityIndicator size="large" color="#A73A05" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}


