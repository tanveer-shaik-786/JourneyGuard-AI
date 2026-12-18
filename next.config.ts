import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["onnxruntime-node"],
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/predict": ["./models/feature_schema.json"],
    "/api/health": ["./models/feature_schema.json"],
    "/api/model/metadata": ["./models/feature_schema.json"],
    "/api/model/metrics": [
      "./models/model_metrics.json",
      "./models/feature_importance.json",
    ],
    "/api/chat": [
      "./models/model_metrics.json",
      "./models/feature_importance.json",
      "./models/feature_schema.json",
    ],
  },
  outputFileTracingExcludes: {
    "*": [
      "./node_modules/onnxruntime-node/bin/napi-v6/darwin/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/win32/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**",
      "./models/abandonment_model.onnx",
      "./ml/**",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
