---
title: GitOps for Docker Swarm
weight: 1
description: Deploy one service from a repository you control, change its image in Git and check how Swarm Deploy handles a manual scale operation.
contents: true
---
Use a disposable, isolated Linux Docker host with Git, access to GitHub and Docker Hub, and a public fork of [deploy-examples](https://github.com/swarm-deploy/deploy-examples). Keep secrets out of the fork. The controller has access to the manager socket and the demo exposes ports 8080 and 8082 without authentication. [Configure authentication](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/authentication.md) before exposing the UI.

## Point the controller at your fork

Clone your fork and work on its `main` branch. In `01-basic/swarm-deploy.yaml`, set `gitops.git.repository` to your fork's HTTPS clone URL. Leave the branch, pull mode, stack file and web settings in place. The controller reads this file locally at startup.

```sh
cd 01-basic
cat stacks.yaml
```

The stack list maps `basic-whoami` to `01-basic/myapp.yaml` relative to the repository root. Start the controller on a Swarm manager. On a fresh engine only, run `docker swarm init` first.

```sh
docker node update --label-add swarm-deploy.data=true "$(docker info --format '{{.Swarm.NodeID}}')"
docker stack deploy --detach=false -c docker-compose.yaml swarm-deploy
docker stack services basic-whoami
```

The node label keeps SQLite on that manager. If the first sync is still running, retry the last command. Look for `basic-whoami_whoami` at `1/1`. Open this address on the manager and check the commit against your fork.

```text
http://localhost:8080/stacks/basic-whoami
```

## Deploy a change through Git

Replace `myapp.yaml` with the following content. This exercise changes the example image from `v1.11.0` to `v1.10.3` and gives Git explicit ownership of the replica count.

```yaml
services:
  whoami:
    image: traefik/whoami:v1.10.3
    deploy:
      replicas: 2
```

```sh
git add myapp.yaml
git commit -m "Run two whoami replicas"
git push origin main
git rev-parse --short HEAD
```

Wait for the next poll. Match the short commit in Deployments and run `docker stack services basic-whoami` again. Expect the new tag and `2/2` replicas. A Git pull alone does not confirm that an image started.

## Observe drift

```sh
docker service scale basic-whoami_whoami=1
```

After the next reconciliation, the service should show `OutOfSync`. Automatic repair is off by default. Restore the demo with `docker service scale basic-whoami_whoami=2` and wait for the next check.

To test automatic repair, add `sync.policy.selfHeal: true` under the stack entry in `stacks.yaml` as shown below. Commit and push that file. Wait for the new revision, repeat the scale to one and watch the controller restore two replicas.

```yaml
stacks:
  - name: basic-whoami
    composeFile: 01-basic/myapp.yaml
    sync:
      policy:
        selfHeal: true
```

[Drift detection](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/drift.md) checks missing services and explicitly configured replica counts. A synced stack can still have an unhealthy application.

## Stop the demo

Remove the controller first so it cannot recreate the workload.

```sh
docker stack rm --detach=false swarm-deploy
docker stack rm --detach=false basic-whoami
```

The local SQLite volume, manager label and fork remain. For a permanent installation, use the [configuration wizard](https://swarm-deploy.github.io/swarm-deploy/docs/configurator/) and review the [reconciliation settings](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/reconciler.md).
