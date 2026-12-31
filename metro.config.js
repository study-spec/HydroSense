const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const projectRoot = fs.realpathSync(__dirname);
const config = getDefaultConfig(projectRoot);

config.resolver.assetExts.push("tflite");

module.exports = withNativeWind(config, {
  input: path.join(projectRoot, "global.css"),
});
