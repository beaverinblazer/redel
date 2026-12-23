import { render } from "preact";
import { App } from "./App";
import { sendTo } from "./feedback/send";
import { COFFEE_ADDRESS, SERVICE, STAND_IN_ADDRESS, TAKES_FEEDBACK } from "./feedback/setting";
import { downloadWatch, installOffer, updateWatch } from "./pwa/offers";
import { versionName } from "./pwa/version";
import "./tokens.css";
import "./app.css";

const root = document.getElementById("app");
if (!root) throw new Error("index.html has no #app");

const standalone =
  matchMedia("(display-mode: standalone)").matches ||
  ("standalone" in navigator && navigator.standalone === true);
const install = installOffer(window, {
  userAgent: navigator.userAgent,
  maxTouchPoints: navigator.maxTouchPoints,
  standalone,
});

// The worker only exists in a build, so dev always shows the files as they are.
const worker = import.meta.env.PROD && "serviceWorker" in navigator;
const update = worker
  ? updateWatch(navigator.serviceWorker, `${import.meta.env.BASE_URL}sw.js`, () => {
      location.reload();
    })
  : undefined;
// Asks the browser not to evict progress and cached audio; WebKit grants it to home-screen apps.
if (standalone && "storage" in navigator) void navigator.storage.persist();

const download = worker ? downloadWatch(navigator.serviceWorker) : undefined;

// What is tried out on the dev server makes no public issue.
const service = import.meta.env.DEV ? { ...SERVICE, address: STAND_IN_ADDRESS } : SERVICE;
const feedback = TAKES_FEEDBACK ? sendTo(service, versionName) : undefined;

// The text served for readers without JavaScript makes room for the app.
root.replaceChildren();
render(
  <App
    install={install}
    update={update}
    download={download}
    feedback={feedback}
    coffee={COFFEE_ADDRESS}
  />,
  root,
);
