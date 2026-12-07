# Implementation documentation: Orders Portal on Amazon EKS

## 1. Problem

An application on Amazon EKS shows Running pods, yet users see intermittent connectivity problems, unreachable
services, failing external requests and unhealthy load balancer targets. The goal is a reliable network architecture
and a repeatable way to find and fix connectivity failures.

## 2. Solution

A small orders application (create, read, update, delete) deployed on the shared EKS cluster in `ap-south-1`,
namespace `venkat`.

| Part | Technology |
|---|---|
| Frontend | React, served by unprivileged nginx (port 8080) |
| Backend | Python FastAPI with uvicorn (port 8000) |
| Database | PostgreSQL 16 (port 5432) |
| External service | `api.frankfurter.dev` (USD to INR exchange rate) |
| Entry point | AWS Application Load Balancer, path `/venkat` |
| CI/CD | GitHub Actions, Amazon ECR, Argo CD |

Application URL: <http://k8s-checkride-ceba0aa12a-262603273.ap-south-1.elb.amazonaws.com/venkat/>

![Architecture](architecture.png)

## 3. Request flow

1. The browser calls the ALB on `/venkat/`. A frontend pod returns the React application.
2. The page calls `/venkat/api/orders`. nginx removes `/venkat` and forwards `/api` to `http://backend:8000`.
3. CoreDNS resolves `backend` to the Service ClusterIP, and kube-proxy picks one ready backend pod.
4. The backend reads PostgreSQL at `postgres:5432`.
5. The page calls `/venkat/api/rate`. The backend calls the external API over HTTPS and returns the rate.
6. The browser multiplies each price in USD by the rate to show rupees.

### Why only the backend calls the external API

The timeout, error handling and logging are in one place, a future API key would not be exposed to the browser,
and the address can be changed with the `EXTERNAL_API_URL` setting without rebuilding the frontend.

## 4. AWS network

- The VPC spans three Availability Zones, each with a public and a private subnet, plus an Internet Gateway and
  one NAT gateway.
- The VPC CNI gives every pod a VPC IP address, so the ALB sends traffic directly to pod IPs (`target-type: ip`).
- The application pods run in public subnets. Outbound traffic is source-NATed to the node IP and leaves through the
  Internet Gateway.

## 5. Kubernetes resources (`k8s/`)

| File | Resources | Notes |
|---|---|---|
| `frontend.yaml` | Deployment (2 replicas), Service | requests 50m / 64Mi, limits 200m / 128Mi |
| `backend.yaml` | Deployment (2 replicas), Service | requests 50m / 64Mi, limits 200m / 192Mi |
| `postgres.yaml` | StatefulSet (1 replica), Service | requests 50m / 128Mi, limits 300m / 256Mi |
| `ingress.yaml` | Ingress (class `alb`, group `checkride`) | health check `/health`, deregistration delay 15 s |
| `kustomization.yaml` | namespace, labels, image tags | the pipeline updates the tags |

All Services are `ClusterIP`; only the frontend is reachable through the Ingress. The namespace quota is 2 vCPU and
3 GiB of memory.

## 6. Backend

| Method and path | Purpose |
|---|---|
| `GET /health` | Liveness and readiness. Does not check the database or the external API |
| `GET /api/orders`, `POST /api/orders` | List and create orders |
| `GET`, `PUT`, `DELETE /api/orders/{id}` | Read, update and delete one order |
| `GET /api/rate` | USD to INR rate from the external API |

Input limits: item 1 to 100 characters, quantity 1 to 1000, unit price 0 to 100000 USD with two decimals.
An unreachable database returns 503; a failed external call returns 502.

Settings: `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (from the Secret `orders-db`) and `EXTERNAL_API_URL`.

## 7. Reliability and security choices

- Two replicas of frontend and backend, each with readiness and liveness probes.
- Rolling updates with `maxSurge: 1` and `maxUnavailable: 0`.
- A `preStop` wait (frontend 20 s, backend 10 s) so traffic can move away before a pod stops.
- Timeouts: nginx to backend 3 s to connect and 5 s to read, database connection 3 s, external API 3 s.
- Application containers run as non-root, with all capabilities dropped and the default seccomp profile.
- GitHub Actions uses OIDC to assume an IAM role, so no AWS access keys are stored.
- The database password is not stored in Git.

## 8. CI/CD (`.github/workflows/ci-cd.yaml`)

On every push to `main`:

1. **test**: backend unit tests and a frontend build.
2. **build-and-push**: builds both images and pushes them to the ECR repository `checkride/venkat` with the tags
   `backend-<commit>` and `frontend-<commit>`.
3. **update-manifest**: writes the new tags into `k8s/kustomization.yaml` and commits them.

Argo CD (application `venkat-orders`, path `k8s`, automated sync with prune and self-heal) applies that commit to
the cluster.

Rollback: revert the commit in Git, or turn off auto-sync and use **History and Rollback** in Argo CD.

## 9. Deploying from scratch

Prerequisites provided by the platform: the EKS cluster, the namespace, the ECR repository, the IAM role for GitHub
Actions, Argo CD and the AWS Load Balancer Controller.

1. Create the database Secret once:
   `kubectl -n venkat create secret generic orders-db --from-literal=password=<password>`
2. Create the Argo CD application: repository `https://github.com/Naidu-medicharla/EKS.git`, revision `main`,
   path `k8s`, namespace `venkat`, automated sync.
3. Push to `main`.

Verify:

```
kubectl -n venkat get pods,endpointslices,ingress
curl http://<ALB address>/venkat/api/orders
curl http://<ALB address>/venkat/api/rate
```

## 10. Troubleshooting

Method: check from outside to inside (load balancer, Ingress, Service, pods, DNS, network rules, application), then
record symptom, investigation, root cause, fix, verification and prevention.

### Failures introduced on purpose

Auto-sync was turned off for these tests, otherwise Argo CD repairs the change.

| | Wrong Service selector | Wrong targetPort |
|---|---|---|
| Introduced with | `kubectl set selector service backend app=backendd` | `kubectl patch service backend --type=json --patch-file scenarios/break-targetport.json` |
| Symptom | HTTP 502 on every request, pods Running | HTTP 502 on every request, pods Running |
| Evidence | `kubectl get endpointslices` shows no endpoints | endpoints are listed on port 9090 |
| Root cause | the selector matches no pod | nothing listens on 9090; the app uses 8000 |
| Fix | `kubectl set selector service backend app=backend` | same patch command with `scenarios/fix-targetport.json` |

Prevention: change Services only through Git with review, and alert when a Service has no ready endpoints.

### Problems found while building

| Problem | Root cause | Resolution |
|---|---|---|
| Pods Pending, "Too many pods" | nodes at their pod IP limit | old pods kept serving; new pods started when slots freed |
| Pipeline could not assume the AWS role | the IAM role did not exist yet | role created by the platform team |
| ALB returned 404 on `/venkat/` | Argo CD auto-sync was off | synced and re-enabled auto-sync |
| HTTP 500 after the database was replaced (found in local testing) | the backend assumed the table still existed | the backend now checks for the table and recreates it |

## 11. Limitations and next steps

| Today | For production |
|---|---|
| HTTP only | HTTPS with an ACM certificate |
| Pods in public subnets | private subnets with a NAT gateway per zone |
| No NetworkPolicy | default deny, then allow the required paths |
| One database pod with `emptyDir`; data is lost on restart | Amazon RDS Multi-AZ |
| Secret created by hand | AWS Secrets Manager with External Secrets |
| Replicas may share a node | topology spread, PodDisruptionBudget, autoscaling |
| `kubectl logs` only | CloudWatch Container Insights and alarms |
