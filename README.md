# React + C# Record Manager

Full-stack record manager: React (Vite) frontend and .NET Minimal API backend with in-memory data.

## Run

1. **Start the API** (from repo root):
   ```bash
   cd RecordManagerApi
   dotnet run
   ```
   API runs at `http://localhost:5000` (or the port shown in the console).

2. **Start the client** (from repo root):
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

3. Use the app: select a row to view/edit details, change fields, click **Save** to persist to the in-memory API.