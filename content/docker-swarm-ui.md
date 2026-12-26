---
title: Docker Swarm UI
description: Inspect stacks, follow deployments and find failed tasks from one web interface. Follow a payments incident through the screens below.
contents: true
---
These screenshots use the Swarm Deploy web app with demonstration data. Open any image for the full view.

## Find the affected stack

The overview puts recent deployments and alerts above the stack list. Here, `payments` has one service out of sync. The other stacks can continue to serve traffic while you investigate.

[![Overview with a payments alert and one out-of-sync service](/screenshots/overview.webp)](/screenshots/overview.webp)

Open **payments**. The service catalog shows the image tag, service type and sync status. In this example the worker still has `2.7.3` while Git specifies `2.8.0`. Compare the desired and live manifests before changing anything.

[![Payments stack with a synced API, an out-of-sync worker and recent deployments](/screenshots/stacks-payments.webp)](/screenshots/stacks-payments.webp)

## Inspect deployments and live tasks

In **Deployments**, narrow the list by stack or service. Open the attempt for the commit in question. A failed migration can stop the rollout before Swarm even creates a new application task.

[![Deployment history with commit IDs, start times and outcomes](/screenshots/deployments.webp)](/screenshots/deployments.webp)

The catalog can still reflect an earlier successful deployment. In **Realtime**, expand the service and inspect the task state, node, error and logs. Compare timestamps with the rollout.

[![Realtime services and their running and desired replica counts](/screenshots/realtime.webp)](/screenshots/realtime.webp)

## Trace a dependency

Select the API in **Graph**. The example shows two upstream callers and dependencies on the payments database and queue. Swarm Deploy infers edges from service metadata. Confirm a suspected dependency with application logs or traces.

[![Dependency graph focused on the payments API, its callers, database and queue](/screenshots/graph.webp)](/screenshots/graph.webp)

## Check the nodes

If unrelated services fail on the same host, open **Cluster**. Check availability, manager roles, labels and node events before changing the service definition.

[![Cluster inventory with one manager and two workers](/screenshots/cluster.webp)](/screenshots/cluster.webp)

## Continue the investigation

Open **Events & Alerts** to check when the issue appeared and whether it repeated. The optional [AI assistant](/guides/assistant/) can use the selected resource as context. For a credential change, check the [cloud-secrets integration](/guides/docker-swarm-secrets/).

[![Active stack synchronization alerts for payments and sandbox](/screenshots/alerts.webp)](/screenshots/alerts.webp)

## Common questions

### Do I need an AI account?

No. The [first deployment](/guides/docker-swarm-gitops/) works without a model API key.

### Will Swarm Deploy adopt every running service?

The [catalog](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/services.md) discovers existing services at startup. Discovery alone does not give GitOps ownership. Configure the stacks you want the controller to manage.

### How do I restrict access?

Set up [HTTP Basic or trusted reverse-proxy authentication](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/authentication.md) before sharing the web UI or API. Keep the manager socket private.
