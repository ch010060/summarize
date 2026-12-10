import { defineUnlistedScript } from "wxt/utils/define-unlisted-script";
import { extractYouTubePageTranscript } from "../lib/youtube-page-transcript";

export default defineUnlistedScript(() => {
  Object.assign(globalThis, {
    readSummarizeCaptions: () => extractYouTubePageTranscript(10_000_000),
  });
});
