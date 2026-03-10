import { AppRegistry } from "react-native";
import App from "./App";
import { name as appName } from "../app.json";

// Register the app
AppRegistry.registerComponent(appName, () => App);

// This is needed for web support if you add it later
if (typeof document !== "undefined") {
  const rootTag = document.getElementById("root");
  AppRegistry.runApplication(appName, { rootTag });
}
