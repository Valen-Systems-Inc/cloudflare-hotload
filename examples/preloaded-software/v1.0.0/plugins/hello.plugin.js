export default {
  name: "hello-plugin",
  version: "1.0.0",
  run(context = {}) {
    return `hello ${context.name ?? "hotload"}`;
  }
};
