# Tic Tac Toe on Kubernetes (CO3)

React + Vite + Tailwind tic-tac-toe game, served by nginx, deployed on minikube.

```text
tictactoe-k8s/
  src/ public/ index.html ...   React app
  docker/40-config.sh           turns ConfigMap/Secret env vars into /config.js at startup
  nginx.conf, Dockerfile        multi-stage image (node build -> nginx)
  k8s/                          configmap, secret, deployment, service, job, cronjob
  k8s/troubleshoot/             deliberately broken deployment (Task 7)
```

## 0. Run locally (optional)

```powershell
npm install
npm run dev
```

## 1. Start the cluster and build the image

```powershell
minikube start --driver=docker
kubectl get nodes
minikube image build -t tictactoe:1.0 .
minikube image ls
```

## 2. Task 3 + 4: ConfigMap and Secret (apply first)

```powershell
kubectl apply -f k8s/configmap.yaml -f k8s/secret.yaml
kubectl get configmap app-config -o yaml
kubectl describe secret app-secret
```

## 3. Task 1: Deployment

```powershell
kubectl apply -f k8s/deployment.yaml
kubectl rollout status deployment/tictactoe
kubectl get deploy,pods -o wide
kubectl logs deploy/tictactoe
```

## 4. Task 2: Service

```powershell
kubectl apply -f k8s/service.yaml
kubectl get svc tictactoe
kubectl get endpoints tictactoe
kubectl port-forward service/tictactoe 8080:80
```

Open http://localhost:8080 (keep that terminal open). Alternative: `minikube service tictactoe --url`.

## 5. Verify Task 3 + 4 inside the pod

```powershell
kubectl exec deploy/tictactoe -- printenv APP_TITLE APP_ENV APP_MESSAGE
kubectl exec deploy/tictactoe -- cat /usr/share/nginx/html/config.js
kubectl exec deploy/tictactoe -- sh -c 'echo "API_KEY is set: $([ -n "$API_KEY" ] && echo yes || echo no)"'
```

The game footer shows Environment, Message and "API key loaded from Secret: yes".

To change the config: edit `APP_MESSAGE` in `k8s/configmap.yaml`, then

```powershell
kubectl apply -f k8s/configmap.yaml
kubectl rollout restart deployment/tictactoe
```

## 6. Task 5: Job

```powershell
kubectl apply -f k8s/job.yaml
kubectl wait --for=condition=complete job/one-time-job --timeout=90s
kubectl get jobs
kubectl get pods -l job-name=one-time-job
kubectl logs job/one-time-job
```

## 7. Task 6: CronJob

```powershell
kubectl apply -f k8s/cronjob.yaml
kubectl get cronjob
kubectl get jobs --watch
```

Press Ctrl+C after a run or two.

```powershell
kubectl logs job/<one-of-the-scheduled-job-names>
kubectl create job manual-run --from=cronjob/scheduled-job
kubectl logs job/manual-run
```

## 8. Task 7: Troubleshooting

Introduce the fault (wrong image tag `tictactoe:9.9`):

```powershell
kubectl apply -f k8s/troubleshoot/broken-deployment.yaml
kubectl get pods
```

New pods show `ErrImagePull` / `ImagePullBackOff`. The old pods keep serving because a rolling update only removes them once the new ones are Ready.

Diagnose:

```powershell
kubectl describe pod <broken-pod-name>
kubectl get events --sort-by=.lastTimestamp
kubectl rollout status deployment/tictactoe --timeout=30s
kubectl get deployment tictactoe -o jsonpath="{.spec.template.spec.containers[0].image}"
```

Look for `Failed to pull image "tictactoe:9.9"` in the events.

Fix (either one):

```powershell
kubectl rollout undo deployment/tictactoe
# or: kubectl apply -f k8s/deployment.yaml
kubectl rollout status deployment/tictactoe
kubectl get pods
```

Reopen http://localhost:8080 to confirm the game works. If the port-forward stopped, run it again.

## 9. Task 8: Demo and explanation

Show: the game in the browser (footer shows config), `kubectl get all`, Job logs, CronJob runs.

```powershell
kubectl get all
kubectl get configmap,secret
```

| Resource | Purpose |
|---|---|
| Deployment | Runs 2 replicas of the nginx pod, self-heals, supports rolling updates and rollback |
| Service (NodePort) | Stable address and load balancing across the pods |
| ConfigMap | Non-sensitive config (title, environment, message) injected as env vars |
| Secret | Sensitive value (`API_KEY`) injected via `secretKeyRef`; only its presence is shown to the browser |
| Job | One-time task that runs to completion and is checked with `kubectl logs` |
| CronJob | Creates a Job every minute (`*/1 * * * *`) |

How config reaches a static React app: the container's startup script (`docker/40-config.sh`) reads the env vars and writes `/config.js`. The page loads it before the app starts. So config changes need no image rebuild.

## Screenshots to capture

1. `kubectl get nodes` and `minikube image ls`
2. `kubectl get deploy,pods` (Running 2/2)
3. `kubectl get svc` and the game in the browser
4. `kubectl exec ... printenv` and `cat config.js`
5. `kubectl get jobs` and `kubectl logs job/one-time-job`
6. `kubectl get cronjob`, `kubectl get jobs --watch`
7. Broken state (`ImagePullBackOff`), `describe pod` events, then the fixed state
8. `kubectl get all`

## Cleanup

```powershell
kubectl delete -f k8s/
kubectl delete job manual-run
minikube stop
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `ErrImagePull` on the good deployment | Rebuild: `minikube image build -t tictactoe:1.0 .` |
| `CreateContainerConfigError` | Apply the ConfigMap and Secret first |
| Blank page after a config change | Hard refresh (Ctrl+F5); restart the port-forward |
| Port 8080 in use | Use another local port, e.g. `8081:80` |
