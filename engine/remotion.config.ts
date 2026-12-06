import {Config} from '@remotion/cli/config';

// Optional: if Remotion's default headless shell crashes on your machine (macOS: "Target closed",
// "icudtl.dat not found"), run with CSE_CHROME_MODE=chrome-for-testing.
if (process.env.CSE_CHROME_MODE === 'chrome-for-testing') Config.setChromeMode('chrome-for-testing');

// Every concurrent frame is a full Chrome tab. Lower this if your machine runs hot / out of RAM.
Config.setConcurrency(Number(process.env.CSE_CONCURRENCY ?? 4));
Config.setOffthreadVideoCacheSizeInBytes(512 * 1024 * 1024);
