---
title: Investigate a failed Docker Swarm deployment
description: Use the optional AI assistant to check a failed deployment against the service that is actually running.
weight: 4
---
Suppose the payments worker failed a health check after a release. The service has since recovered. A healthy task now tells you little about the failed attempt.

## Prepare the assistant

Configure an [OpenAI-compatible endpoint](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/assistant/configuration.md) and a model that supports tools. Decide which logs and metadata you can send to the provider. Mount the API key as a secret.

Merge this read-only tool selection into the configured assistant section. An empty list permits all registered tools.

```yaml
assistant:
  tools:
    - target_resolve
    - deployment_list
    - deployment_get
    - deploy_timeline_get
    - service_health_get
    - service_task_list
    - service_logs_get
```

## Ask about one attempt

Open the failed deployment in the [web UI](/docker-swarm-ui/), open the assistant and verify the deployment reference attached to the message. Try this prompt.

> Which commit failed? Show the first failed step and its timestamp. Did a new worker task start? Compare that attempt with the current task and flag missing evidence.

Check the answer against the deployment timeline. If an init job failed, inspect that job's output. If a replacement task started, compare its task ID and timestamps with the log window. A log from an older replica may describe an unrelated incident.

## Verify the fix

After correcting the cause, check the next deployment attempt and the actual replica count. Keep the original failed attempt in the incident record. See the [tool reference](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/assistant/tools.md) before granting any additional access.
