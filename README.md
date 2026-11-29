# ChunavSaathi

An independent student voter-information platform for India. ChunavSaathi is
not affiliated with the Election Commission of India.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Reference election and
state data is included under `demo-data/`.

## Validation

```bash
npm run lint
npm test
npm run build
```

## Antideploy

This repository is registered as an Antideploy application in
[`.antideploy.json`](./.antideploy.json). The application ID is public metadata;
credentials belong in Antideploy's encrypted environment variables, never in
this repository.

The app uses Firebase Authentication and Firestore. Configure the variables
listed in [`.env.example`](./.env.example) in the Antideploy application before
deploying to enable those features. Local and production builds can complete
without Firebase credentials, but sign-in and profile persistence require a
valid Firebase project configuration and server-side Firebase Admin
credentials.

The deploy should use the repository root, install from `package-lock.json`,
build with `npm run build`, and serve with `npm start`.
