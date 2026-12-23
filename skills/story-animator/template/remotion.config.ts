import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// A busy machine can take a while to fetch a font on the first frame: wait for it instead of failing.
Config.setDelayRenderTimeoutInMilliseconds(120000);
