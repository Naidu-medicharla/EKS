# Sunday plan: learn and troubleshoot (2:00 to 6:00 pm)

**These commands have not been run on the cluster yet.** If a result differs from "Expect", that is a real troubleshooting exercise: 
note it and investigate.

## Timetable
| Time | Task | Done |
|---|---|---|
| 2:00-2:15 | Wait for nodes | [ ] |
| 2:15-2:45 | Connect Argo CD | [ ] |
| 2:45-3:00 | Check the working app (baseline) | [ ] |
| 3:00-4:45 | Scenarios 1 to 5 (about 20 minutes each) | [ ] |
| 4:45-5:15 | Repeat 1, 2 and 3 without reading | [ ] |
| 5:15-5:45 | Rehearse the demo, take screenshots | [ ] |
| 5:45-6:00 | Restore everything, final check | [ ] |

## Setup (every new terminal)
```cmd
set "KUBECONFIG=C:\Users\ADMIN\Downloads\kubeconfig-venkat (2).yaml"
cd c:\Users\ADMIN\Downloads\eks-checkride\EKS
git pull
```

## 1. Connect Argo CD
```cmd
kubectl get pods -n argocd
kubectl -n argocd port-forward svc/argocd-server 8085:443
```
Open https://localhost:8085, then **+ New App**:
name `venkat-orders`, project `venkat`, repo `https://github.com/Naidu-medicharla/EKS.git`, revision `main`, path `k8s`, cluster `https://kubernetes.default.svc`, namespace `venkat`.
Sync policy: Automatic, with Prune and Self Heal.

**Expect:** Synced and Healthy.
**Learn:** Synced = cluster matches Git. Healthy = pods work.

## 2. Baseline
```cmd
kubectl get deploy -o wide
kubectl get pods
kubectl get endpointslices
curl -H "Host: venkat.checkride.local" http://k8s-checkride-ceba0aa12a-262603273.ap-south-1.elb.amazonaws.com/api/orders
curl -H "Host: venkat.checkride.local" http://k8s-checkride-ceba0aa12a-262603273.ap-south-1.elb.amazonaws.com/api/rate
```
**Expect:** newest image tags, 4 pods ready, 2 endpoints per Service, orders and a rate.

**10-request check** (used in the scenarios; shows only status codes):
```cmd
for /L %i in (1,1,10) do @curl -s -o NUL -w "%{http_code} " --max-time 10 -H "Host: venkat.checkride.local" http://k8s-checkride-ceba0aa12a-262603273.ap-south-1.elb.amazonaws.com/api/orders
```

## Before breaking anything
In Argo CD: app > **Details** > **Sync Policy** > **Disable auto-sync**. Otherwise Argo repairs your break.

**To restore after each scenario:** click **Sync**, wait for Healthy, run the 10-request check.
**Method:** Symptom > Investigate > Root cause > Fix > Verify > Prevent.

## Scenario 1: pods Running, service unreachable
Break:
```cmd
kubectl patch svc backend -p "{\"spec\":{\"selector\":{\"app\":\"backendd\"}}}"
```
Investigate:
```cmd
kubectl get pods
kubectl get endpointslices
kubectl describe svc backend
```
**Expect:** 502; pods Running; backend has no endpoints.
**Root cause:** the selector matches no pod labels.
**Fix:** Sync. **Prevent:** change only through Git and review.

## Scenario 2: intermittent failures
Break:
```cmd
kubectl apply -f scenarios\bad-pod.yaml
```
Investigate (run the 10-request check first):
```cmd
kubectl get endpointslices
kubectl get pods --show-labels -o wide
kubectl describe pod backend-bad
```
**Expect:** a mix of 200 and 502; three backend endpoints instead of two.
**Root cause:** a pod with a matching label, no app listening and no readiness probe.
**Fix:** `kubectl delete pod backend-bad` (Sync does not remove it, because it is not in Git).
**Prevent:** always set readiness probes; use careful labels.

## Scenario 3: DNS, wrong service name
Break:
```cmd
kubectl set env deploy/frontend BACKEND_URL=http://backend-wrong:8000
```
Investigate:
```cmd
kubectl get pods
kubectl logs <the-failing-pod> --previous
kubectl get svc
```
**Expect:** new pod in CrashLoopBackOff with "host not found in upstream"; **the app still works**.
**Root cause:** no Service has that name.
**Fix:** Sync (or `kubectl rollout undo deploy/frontend`). **Prevent:** keep names in Git; `maxUnavailable: 0` protects users.

## Scenario 4: external requests fail
Break:
```cmd
kubectl set env deploy/backend EXTERNAL_API_URL=https://wrong-host.invalid/
```
Investigate (wait for the rollout to finish):
```cmd
curl -i -H "Host: venkat.checkride.local" http://k8s-checkride-ceba0aa12a-262603273.ap-south-1.elb.amazonaws.com/api/rate
kubectl logs -l app=backend --tail=50
```
**Expect:** `/api/rate` returns 502 and the log says "External API call failed"; orders still work.
**Root cause:** the external host name does not resolve.
**Fix:** Sync. **Prevent:** timeouts, separate endpoint, health checks that ignore third parties.

## Scenario 5: load balancer reports unhealthy targets
Break:
```cmd
kubectl annotate ingress frontend alb.ingress.kubernetes.io/healthcheck-path=/api/wrong --overwrite
```
Investigate: AWS console > EC2 > Target Groups > your group > Targets (you may not have permission), and:
```cmd
kubectl describe ingress frontend
```
**Expect:** targets unhealthy with 404. Requests **may still succeed**: if all targets are unhealthy, an ALB sends traffic to them anyway.
**Root cause:** the health check path does not exist.
**Fix:** Sync. If the annotation stays wrong:
```cmd
kubectl annotate ingress frontend alb.ingress.kubernetes.io/healthcheck-path=/health --overwrite
```

## Before you finish
- [ ] `kubectl get pod backend-bad` says NotFound
- [ ] Argo CD auto-sync is turned back **on**
- [ ] App is Synced and Healthy
- [ ] `/api/orders` and `/api/rate` return 200

## Questions to answer aloud
1. Pods are Running but unreachable: what do you check, in order?
2. What is the difference between "connection refused" and "timeout"?
3. Readiness probe versus liveness probe?
4. Why is the backend ClusterIP?
5. How does a request get out to the internet from a pod?
6. Why Argo CD instead of `kubectl apply` from the pipeline?
