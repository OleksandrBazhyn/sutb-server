import fs from "fs";
import path from "path";

export class Logger {
  private static logFile = path.join(process.cwd(), "sutb-server.log");

  private static write(level: "INFO" | "ERROR", message: string): void {
    const line = `[${new Date().toISOString()}] [${level}] ${message}\n`;
    try {
      fs.appendFileSync(Logger.logFile, line, { encoding: "utf8" });
    } catch {
      console.log(line);
    }
  }

  static info(message: string): void {
    Logger.write("INFO", message);
  }

  static error(message: string): void {
    Logger.write("ERROR", message);
  }
}
