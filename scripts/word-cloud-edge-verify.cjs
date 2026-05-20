const fs = require("fs/promises");
const path = require("path");
const { chromium } = require("playwright");
const { spawn } = require("child_process");

const root = process.cwd();
const scriptDir = __dirname;
const outDir = path.resolve(root, "artifacts/word-cloud-verification/redesign/final");
const port = Number(process.env.WORD_CLOUD_VERIFY_PORT || 3021);
const serverPath = path.join(scriptDir, "word-cloud-static-server.cjs");

function waitForServer(proc) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      settled = true;
      reject(new Error("server timeout"));
    }, 15000);

    proc.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      if (!settled && text.includes("ready")) {
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    });
    proc.stderr.on("data", (chunk) => process.stderr.write(chunk));
    proc.on("exit", (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`server exited ${code}`));
      }
    });
  });
}

function edgeExecutablePath() {
  return (
    process.env.EDGE_EXECUTABLE_PATH ||
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
  );
}

async function sectionReport(page) {
  return page.evaluate(() => {
    function luminance(rgb) {
      const parts = rgb.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number) || [0, 0, 0];
      return (0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]) / 255;
    }

    const nav = document.querySelector(".cloud-section-nav");
    const sections = Array.from(document.querySelectorAll(".cloud-section")).map((section) => {
      const title = section.querySelector("h1,h2");
      const titleRect = title?.getBoundingClientRect();
      const chips = Array.from(section.querySelectorAll(".word-chip")).map((chip) => {
        const rect = chip.getBoundingClientRect();
        return {
          text: chip.querySelector("span")?.textContent?.trim() || "",
          size: parseFloat(getComputedStyle(chip).fontSize),
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        };
      });
      const overlaps = [];
      for (let i = 0; i < chips.length; i += 1) {
        for (let j = i + 1; j < chips.length; j += 1) {
          const a = chips[i];
          const b = chips[j];
          if (!(a.right + 8 <= b.left || b.right + 8 <= a.left || a.bottom + 8 <= b.top || b.bottom + 8 <= a.top)) {
            overlaps.push(`${a.text} / ${b.text}`);
          }
        }
      }
      const rect = section.getBoundingClientRect();
      return {
        id: section.id,
        title: title?.textContent?.trim() || "",
        height: Math.round(rect.height),
        background: getComputedStyle(section).backgroundColor,
        backgroundLuminance: luminance(getComputedStyle(section).backgroundColor),
        titleNoWrap: titleRect ? titleRect.height < parseFloat(getComputedStyle(title).fontSize) * 1.25 : false,
        centerLargest: chips.length > 1 ? chips[0].size > Math.max(...chips.slice(1).map((chip) => chip.size)) : true,
        chipCount: chips.length,
        overlapCount: overlaps.length,
        overlaps,
        firstSizes: chips.slice(0, 8).map((chip) => ({ text: chip.text, size: Math.round(chip.size * 10) / 10 })),
      };
    });

    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      titles: sections.map((section) => section.title),
      navExists: Boolean(nav),
      navLinks: Array.from(document.querySelectorAll(".cloud-section-nav__link")).map((item) => item.textContent.trim()),
      sections,
    };
  });
}

async function homePreviewReport(page) {
  return page.evaluate(() => {
    const panel = document.querySelector(".home-screen--analytics .analytics-panel--heroic");
    const cloud = panel?.querySelector(".word-cloud--preview");
    const chips = Array.from(cloud?.querySelectorAll(".word-chip") || []).map((chip) => {
      const rect = chip.getBoundingClientRect();
      return {
        text: chip.querySelector("span")?.textContent?.trim() || "",
        size: parseFloat(getComputedStyle(chip).fontSize),
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      };
    });
    const overlaps = [];
    for (let i = 0; i < chips.length; i += 1) {
      for (let j = i + 1; j < chips.length; j += 1) {
        const a = chips[i];
        const b = chips[j];
        if (!(a.right + 6 <= b.left || b.right + 6 <= a.left || a.bottom + 6 <= b.top || b.bottom + 6 <= a.top)) {
          overlaps.push(`${a.text} / ${b.text}`);
        }
      }
    }
    const panelRect = panel?.getBoundingClientRect();
    const cloudRect = cloud?.getBoundingClientRect();
    return {
      panelVisible: Boolean(panel && panelRect && panelRect.width > 0 && panelRect.height > 0),
      cloudVisible: Boolean(cloud && cloudRect && cloudRect.width > 0 && cloudRect.height > 0),
      chipCount: chips.length,
      centerLargest: chips.length > 1 ? chips[0].size > Math.max(...chips.slice(1).map((chip) => chip.size)) : true,
      overlapCount: overlaps.length,
      overlaps,
      firstSizes: chips.slice(0, 8).map((chip) => ({ text: chip.text, size: Math.round(chip.size * 10) / 10 })),
    };
  });
}

(async () => {
  await fs.mkdir(outDir, { recursive: true });
  const server = spawn(process.execPath, [serverPath], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await waitForServer(server);
    const browser = await chromium.launch({
      headless: true,
      executablePath: edgeExecutablePath(),
      args: ["--disable-gpu", "--disable-extensions", "--no-first-run", "--no-default-browser-check"],
    });
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/zh/word-cloud?verify=redesign`, { waitUntil: "networkidle" });
    const shots = [
      ["cloud-section-all", "section-01-all.png"],
      ["cloud-section-enterprise", "section-02-enterprise.png"],
      ["cloud-section-technology", "section-03-technology.png"],
      ["cloud-section-policy", "section-04-policy.png"],
    ];
    for (const [id, file] of shots) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, file), fullPage: false });
    }

    const desktop = await sectionReport(page);
    const home = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
    await home.goto(`http://127.0.0.1:${port}/zh?verify=home`, { waitUntil: "networkidle" });
    await home.locator("#analytics").scrollIntoViewIfNeeded();
    await home.waitForTimeout(250);
    await home.screenshot({ path: path.join(outDir, "home-word-cloud-preview.png"), fullPage: false });
    const homePreview = await homePreviewReport(home);
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true });
    await mobile.goto(`http://127.0.0.1:${port}/zh/word-cloud?verify=mobile`, { waitUntil: "networkidle" });
    const mobileReport = await sectionReport(mobile);
    await browser.close();

    const report = { desktop, mobile: mobileReport, homePreview };
    await fs.writeFile(path.join(outDir, "edge-dom-report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({
      outDir,
      desktopSummary: desktop.sections.map((section) => ({
        title: section.title,
        chipCount: section.chipCount,
        overlapCount: section.overlapCount,
        titleNoWrap: section.titleNoWrap,
        centerLargest: section.centerLargest,
      })),
      mobileSummary: mobileReport.sections.map((section) => ({
        title: section.title,
        chipCount: section.chipCount,
        overlapCount: section.overlapCount,
        titleNoWrap: section.titleNoWrap,
        centerLargest: section.centerLargest,
      })),
      homePreview: {
        chipCount: homePreview.chipCount,
        overlapCount: homePreview.overlapCount,
        centerLargest: homePreview.centerLargest,
        panelVisible: homePreview.panelVisible,
        cloudVisible: homePreview.cloudVisible,
      },
      navLinks: desktop.navLinks,
    }, null, 2));
  } finally {
    server.kill();
  }
})();
