const { createServer } = require("node:http");
const next = require("next");

const port = Number.parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((request, response) => handle(request, response)).listen(
      port,
      () => {
        console.log(`Visionary Network is listening on port ${port}.`);
      },
    );
  })
  .catch((error) => {
    console.error("Could not start the Next.js server:", error);
    process.exit(1);
  });
