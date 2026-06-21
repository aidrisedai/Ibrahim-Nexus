import React from "react";
import { Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import ServerSelect from "./pages/ServerSelect";
import DiscordGuilds from "./pages/DiscordGuilds";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Checkout from "./pages/Checkout";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import DashboardLayout from "./pages/Dashboard";
import Overview from "./pages/Overview";
import Chat from "./pages/Chat";
import Commands from "./pages/Commands";
import Moderation from "./pages/Moderation";
import Welcome from "./pages/Welcome";
import Settings from "./pages/Settings";
import Team from "./pages/Team";
import Monitor from "./pages/Monitor";
import Connect from "./pages/Connect";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/connect" element={<Connect />} />
      <Route path="/select" element={<ServerSelect />} />
      <Route path="/discord/guilds" element={<DiscordGuilds />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/checkout/success" element={<CheckoutSuccess />} />
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<Overview />} />
        <Route path="chat" element={<Chat />} />
        <Route path="commands" element={<Commands />} />
        <Route path="moderation" element={<Moderation />} />
        <Route path="monitor" element={<Monitor />} />
        <Route path="welcome" element={<Welcome />} />
        <Route path="settings" element={<Settings />} />
        <Route path="team" element={<Team />} />
      </Route>
    </Routes>
  );
}

export default App;
