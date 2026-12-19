import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import HistoryView from "../views/HistoryView.vue";
import SettingsView from "../views/SettingsView.vue";
import { pages } from "./pages";

const views = { home: HomeView, history: HistoryView, settings: SettingsView };

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...pages.map(({ name, path }) => ({ name, path, component: views[name] })),
    { path: "/:pathMatch(.*)*", redirect: { name: "home" } },
  ],
  scrollBehavior: (to, from, savedPosition) => savedPosition ?? { top: 0 },
});
