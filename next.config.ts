import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["onnxruntime-node"],
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/predict": [
      "./models/feature_schema.json",
      // The native binding links against this shared library at load time,
      // but file tracing only picks up the .node file, not the .so next to it.
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1",
    ],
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
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_cuda.so",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime_providers_tensorrt.so",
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
