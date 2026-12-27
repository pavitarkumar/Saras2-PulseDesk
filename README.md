# PulseDesk (`Saras2-PulseDesk`)

**ACT103 · Predict with Machine Learning**

This project trains an ensemble to predict customer satisfaction and turns the result into support recommendations. The dataset contains 2,000 synthetic service cases. The trained forest is bundled for an immediate demo.

## Run this project

Install [Node.js 24](https://nodejs.org/) or newer. Extract the ZIP first. On Windows double-click **START-WINDOWS.cmd** in this folder. On any OS, open a terminal in this folder and run

```sh
node server.js
```

Open [http://127.0.0.1:3103](http://127.0.0.1:3103). Keep the terminal open. Stop it with Ctrl+C. Do not open the HTML file directly. The default mode needs no package installation, API key, sign-in or network connection after Node is installed.

Run `node --test` for the included automated tests. They start a temporary server on a free port with external services disabled. For the live walkthrough, use this folder’s project report and the steps below.

## One-minute demonstration

1. **Typical** starts at approximately 85%. Change **Resolved on first contact?** or a slider to see the score update.
2. Select **At risk**. Save that case, read the recommendations and click **Try it**. The estimate changes from about 3% to 77% when the reply is capped at 10 minutes, the issue is resolved on first contact and the delivery is on time.
3. Select **Happy** to see approximately 96%. Open **History** to restore the at-risk inputs or export a CSV. History is stored only in this browser.
4. Open **Model report** to compare the forest against one tree and a majority classifier. Show the feature ranking and download the metrics.

## Train the model yourself

```sh
node generate-data.js
node train.js
node --test
node server.js
```

The first command regenerates the supplied synthetic CSV, overwriting any edits to that file. Skip it to train on the existing file. Restart a running server after training. Tests for the bundled dataset assume its original rows and schema.

| File | Purpose |
| --- | --- |
| generate-data.js | Reproducible simulated features and noisy binary outcomes |
| public/support.csv | Raw synthetic data with headers |
| forest.js | Feature checks, bootstrap sampling, CART, random forest prediction and metrics |
| train.js | Seeded shuffle, split, models, evaluation and permutation experiment |
| model.json | Learned tree thresholds and leaf probabilities |
| public/metrics.json | Held-out test metrics and feature ranking |
| advice.js | Service recommendations and scenario comparison |
| server.js | Loads the model and serves the web UI and prediction endpoint |

## Data dictionary

| Column | Meaning |
| --- | --- |
| reply_minutes | Integer from 0 to 120 |
| first_contact_resolution | 1 for yes and 0 for no |
| prior_tickets | Integer from 0 to 6 |
| delay_days | Integer from 0 to 7 |
| previous_rating | Earlier customer rating from 1 to 5 |
| satisfied | Simulated outcome, 1 for satisfied and 0 for dissatisfied |

## Method and results

The seeded shuffle assigns 1,600 cases to training and 400 to testing. Only the first five columns enter the model. Each of 41 trees draws a bootstrap sample of the training set, then checks two randomly chosen features at each split. The split minimises weighted Gini impurity with at least ten examples in each child and maximum depth seven. The forest averages the positive-class fraction at each reached leaf. An estimate of at least 0.5 predicts satisfaction.

| Held-out metric | Value |
| --- | ---: |
| Majority baseline accuracy | 62.00% |
| One tree accuracy | 81.00% |
| Forest accuracy | 82.25% |
| Precision for satisfied | 80.00% |
| Recall for satisfied | 71.05% |
| F1 for satisfied | 75.26% |

The confusion matrix contains 108 true positives, 221 true negatives, 27 false positives and 44 false negatives. Permutation importance averages the accuracy loss over eight independent shuffles of one feature. First-contact resolution had the greatest drop, 9.63 percentage points.

The recommendations use explicit service rules. The comparison rescores modified inputs while preserving prior tickets and past rating. The estimate is uncalibrated and shows a model association. It cannot establish a causal effect or real-world performance. Revalidate on representative consented data before any operational use.

## API

Send a JSON POST to `/api/predict` with `{"values":[18,1,2,1,4]}`. The response includes probability, label, two actions, the alternate feature vector and a second probability. The API rejects out-of-range and malformed fields.

The DM Sans license is included in `public/fonts`.

## Git and deployment

Repository: [https://github.com/pavitarkumar/Saras2-PulseDesk](https://github.com/pavitarkumar/Saras2-PulseDesk)

This folder is a self-contained, deployable repository with a `Dockerfile`, `render.yaml` Blueprint, and GitHub Actions CI workflow (`.github/workflows/ci.yml`).

### Deploy on Render (recommended)

1. Go to [Render](https://render.com/) → **New** → **Blueprint** (or **Web Service** using Docker).
2. Connect `pavitarkumar/Saras2-PulseDesk` (`main` branch).
3. Leave the root directory blank. The included `render.yaml` configures Docker, port `8080`, `HOST=0.0.0.0`, and health check path `/health`.

As an alternative on a Node host, use Node 24, set `HOST=0.0.0.0`, build with `node --version`, and start with `node server.js`. Static hosting alone cannot run this API.

### Test with Docker locally

```sh
docker build -t saras2-pulsedesk .
docker run --rm -p 3103:8080 saras2-pulsedesk
```

Review staged files before committing. Keep credentials, runtime databases, and local environment files out of Git. The service is designed for coursework; add authentication, quotas, and monitoring before using real customer information.
