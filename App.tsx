// App.tsx
import { registerRootComponent } from "expo";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import HomeScreen from "./src/screens/HomeScreen";
import MemoListPage from "./src/screens/MemoListPage";
import SplashScreen from "./src/screens/SplashScreen";
import StatsPage from "./src/screens/StatsPage";
import TaskListPage from "./src/screens/TaskListPage";

const Stack = createNativeStackNavigator();

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="TaskList" component={TaskListPage} />
          <Stack.Screen name="MemoList" component={MemoListPage} />
          <Stack.Screen name="Stats" component={StatsPage} />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

export default registerRootComponent(App);
