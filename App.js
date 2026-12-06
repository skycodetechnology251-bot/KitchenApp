import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, BasketProvider, PlaceProvider, useAuth, useBasket, FavProvider } from './src/state';
import { colors } from './src/theme';
import { Loading } from './src/ui';
import { Bump } from './src/motion';

import TodayScreen from './src/screens/TodayScreen';
import MenuScreen from './src/screens/MenuScreen';
import DishScreen from './src/screens/DishScreen';
import BasketScreen from './src/screens/BasketScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import OrderScreen from './src/screens/OrderScreen';
import AccountScreen from './src/screens/AccountScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PlaceScreen from './src/screens/PlaceScreen';
import WalletScreen from './src/screens/WalletScreen';
import PlansScreen from './src/screens/PlansScreen';
import NewPlanScreen from './src/screens/NewPlanScreen';
import AddressesScreen from './src/screens/AddressesScreen';
import AddressFormScreen from './src/screens/AddressFormScreen';
import AddPhoneScreen from './src/screens/AddPhoneScreen';
import SignupScreen from './src/screens/SignupScreen';
import HealthScreen from './src/screens/HealthScreen';
import ServerScreen from './src/screens/ServerScreen';
import { BUILT_IN_SERVER, forgetServer, loadServer, refreshServerInfo } from './src/config';
import { ServerContext } from './src/serverContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.paper, primary: colors.chilli, card: colors.surface, text: colors.ink, border: colors.line },
};

// Simple drawn tab icons, so the app needs no icon font.
function TabIcon({ name, focused }) {
  const c = focused ? colors.chilli : colors.faint;
  const shapes = {
    Today: <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: c, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} /></View>,
    Menu: <View style={{ gap: 3 }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 18, height: 2.5, borderRadius: 2, backgroundColor: c }} />)}</View>,
    Orders: <View style={{ width: 16, height: 20, borderRadius: 3, borderWidth: 2, borderColor: c, padding: 2, gap: 2 }}><View style={{ height: 2, backgroundColor: c }} /><View style={{ height: 2, width: 6, backgroundColor: c }} /></View>,
    Account: <View style={{ alignItems: 'center' }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c }} /><View style={{ width: 16, height: 8, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: c, marginTop: 2 }} /></View>,
  };
  return <Bump value={focused} amount={focused ? 1.22 : 1}>{shapes[name]}</Bump>;
}

function Tabs() {
  const { count } = useBasket();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.chilli,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        animation: 'shift',
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Menu" component={MenuScreen} options={{ tabBarBadge: count || undefined, tabBarBadgeStyle: { backgroundColor: colors.chilli } }} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, customer } = useAuth();
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.paper }}><Loading label="Setting the table…" /></View>;

  // Google sign-ups must add a mobile number before anything else.
  if (customer?.needs_phone) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
        <Stack.Screen name="AddPhone" component={AddPhoneScreen} />
      </Stack.Navigator>
    );
  }

  // Right after sign-up: the food & health form (Save or Skip for now), once.
  if (customer?.needs_health) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
        <Stack.Screen name="HealthFirst" component={HealthScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '700' },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.paper },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="Dish" component={DishScreen} options={{ headerShown: false, presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }} />
      <Stack.Screen name="Basket" component={BasketScreen} options={{ title: 'Your cart', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Order" component={OrderScreen} options={{ headerShown: false, animation: 'fade_from_bottom' }} />
      <Stack.Screen name="Wallet" component={WalletScreen} options={{ title: 'Wallet' }} />
      <Stack.Screen name="Plans" component={PlansScreen} options={{ title: 'Meal plans' }} />
      <Stack.Screen name="NewPlan" component={NewPlanScreen} options={{ title: 'Start a meal plan' }} />
      <Stack.Screen name="Addresses" component={AddressesScreen} options={{ title: 'Saved addresses' }} />
      <Stack.Screen name="AddressForm" component={AddressFormScreen} options={{ title: 'Address' }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Your details' }} />
      <Stack.Screen name="Health" component={HealthScreen} options={{ title: 'Food & health' }} initialParams={{ edit: true }} />
      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Signup" component={SignupScreen} options={{ title: 'Sign up' }} />
        <Stack.Screen name="Place" component={PlaceScreen} options={{ title: 'Deliver to' }} />
      </Stack.Group>
    </Stack.Navigator>
  );
}

export default function App() {
  // null = still reading the phone, false = ask for the server, true = connected
  const [connected, setConnected] = useState(null);
  const [session, setSession] = useState(0); // a new value remounts everything after a server change

  useEffect(() => {
    loadServer().then((ok) => {
      setConnected(ok);
      if (ok) refreshServerInfo();
    });
  }, []);

  const server = React.useMemo(() => ({
    canChange: !BUILT_IN_SERVER,
    changeServer: async () => { await forgetServer(); setConnected(false); },
  }), []);

  if (connected === null) return <View style={{ flex: 1, backgroundColor: colors.paper }} />;

  return (
    <SafeAreaProvider>
      {connected ? (
        <ServerContext.Provider value={server}>
          <AuthProvider key={session}>
            <PlaceProvider>
              <BasketProvider><FavProvider>
                <NavigationContainer theme={navTheme}>
                  <StatusBar style="dark" />
                  <Root />
                </NavigationContainer>
              </FavProvider></BasketProvider>
            </PlaceProvider>
          </AuthProvider>
        </ServerContext.Provider>
      ) : (
        <>
          <StatusBar style="dark" />
          <ServerScreen onConnected={() => { setSession((n) => n + 1); setConnected(true); }} />
        </>
      )}
    </SafeAreaProvider>
  );
}
