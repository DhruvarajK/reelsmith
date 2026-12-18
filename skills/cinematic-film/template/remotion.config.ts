import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(97); // film grain needs a high-quality intermediate
Config.setOverwriteOutput(true);
// The film camera renders on the GPU. "angle" works on Mac and Windows; on a Linux box without a
// GPU use "swangle" (slow, but the same picture).
Config.setChromiumOpenGlRenderer("angle");
Config.setConcurrency(2); // every worker holds its own GPU context; more is slower, not faster
Config.setDelayRenderTimeoutInMilliseconds(180000);
