---
title: Docker Compose vs Docker Swarm
weight: 1
description: Run the same HTTP service with Compose and Swarm. Compare updates, task replacement and the work involved in adding a second host.
contents: true
---
Choose Compose for a single host when recreating containers during a deployment is acceptable. Consider Swarm when you need service-level rolling updates, a scheduler across hosts or native Docker secrets. A single manager can demonstrate those features, but losing that machine still stops the application.

## Run the same workload

Use an isolated test machine with Docker Engine, the Compose plugin and port 8090 available. Save this as `stack.yaml`. Both commands below use the same published image. The [stack CLI](https://docs.docker.com/engine/swarm/stack-deploy/) supports the older Compose v3 format, so check compatibility before moving an existing project.

```yaml
version: "3.8"
services:
  echo:
    image: traefik/whoami:v1.11.0
    ports:
      - "8090:80"
    deploy:
      replicas: 1
      update_config:
        parallelism: 1
        order: start-first
```

With Compose, start the container, check the response and release the port before trying Swarm.

```sh
docker compose -p compare -f stack.yaml up -d
curl http://localhost:8090
docker compose -p compare -f stack.yaml down
```

On a fresh, dedicated engine run `docker swarm init` once. Skip that command on an existing test manager. Then deploy the stack and increase the replica count.

```sh
docker stack deploy --detach=false -c stack.yaml compare
docker service scale compare_echo=2
docker service ps compare_echo
curl http://localhost:8090
```

Requests to the published port can now reach either replica through the routing mesh. The hostname in the response identifies the container. A second replica on the same machine still shares its failure domain.

## Change the desired state

Set `replicas: 2` in the file to keep the manual change. Set the image tag to `v1.10.3` for a test rollback and repeat the stack deploy command. Inspect `docker service ps compare_echo`. The update policy starts one replacement at a time before stopping its predecessor. Allow spare capacity and add an application health check for a real deployment.

| Decision | Compose | Swarm |
| --- | --- | --- |
| Where does it run? | The selected Docker host | Eligible nodes chosen by the scheduler |
| How does an image change reach the app? | Recreate affected containers with `compose up` | Update service tasks according to the rollout policy |
| What if a host fails? | Recover that host or move the project | Replacement tasks can run elsewhere with manager quorum, capacity and accessible data |
| Where does state live? | Volumes or mounts on the target host | Local volumes still belong to individual nodes |

## Move beyond one machine

Adding a worker gives the scheduler another place to run tasks. It does not add a vote to the manager quorum. Plan for [manager recovery](https://docs.docker.com/engine/swarm/admin_guide/) and test where your data will be available before moving a database.

Remove the demo with `docker stack rm --detach=false compare`. This leaves Swarm mode enabled. If you want Git to own the replica count and image tag, follow the [Swarm GitOps guide](/guides/docker-swarm-gitops/).
