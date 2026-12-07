import './global.css';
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
import NoServiceScreen from './src/screens/NoServiceScreen';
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
  const bg = focused ? 'bg-zred' : 'bg-faint';
  const bd = focused ? 'border-zred' : 'border-faint';
  const shapes = {
    Today: <View className={`h-5 w-5 items-center justify-center rounded-full border-2 ${bd}`}><View className={`h-2 w-2 rounded-full ${bg}`} /></View>,
    Menu: <View className="gap-[3px]">{[0, 1, 2].map((i) => <View key={i} className={`h-[2.5px] w-[18px] rounded-sm ${bg}`} />)}</View>,
    Orders: <View className={`h-5 w-4 gap-0.5 rounded-[3px] border-2 p-0.5 ${bd}`}><View className={`h-0.5 ${bg}`} /><View className={`h-0.5 w-1.5 ${bg}`} /></View>,
    Account: <View className="items-center"><View className={`h-[9px] w-[9px] rounded-full ${bg}`} /><View className={`mt-0.5 h-2 w-4 rounded-t-lg ${bg}`} /></View>,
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
  if (!ready) return <View className="flex-1 bg-canvas"><Loading label="Setting the table…" /></View>;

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
      <Stack.Screen name="Dish" component={DishScreen} options={{ headerShown: false, presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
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
        <Stack.Screen name="NoService" component={NoServiceScreen} options={{ headerShown: false, animation: 'fade_from_bottom' }} />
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

  if (connected === null) return <View className="flex-1 bg-canvas" />;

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
