---
title: Update Docker Swarm configs from Git
weight: 3
description: Change an Nginx configuration without removing the stack or editing the config name on every deployment.
---
A redeploy can fail with `only updates to Labels are allowed` when the contents of an existing Docker config change. [Swarm configs](https://docs.docker.com/engine/swarm/configs/) are immutable. Create a new object for the new contents and keep the path inside the container stable.

## Start with a file-backed config

Add this service and the referenced file to a test stack. The file `default.conf` sits beside the Compose file.

```yaml
services:
  web:
    image: nginx:alpine
    configs:
      - source: site
        target: /etc/nginx/conf.d/default.conf
configs:
  site:
    file: ./default.conf
```

```nginx
server {
    listen 80;
    location / { return 200 "release one\n"; }
}
```

With the Docker CLI alone, change the logical key `site` in both places to `site_v2` before deploying the changed file. Only remove the old object when no service needs it and your rollback window has passed.

## Automate the name change

Merge this setting into the Swarm Deploy runtime configuration and restart the controller. It applies across the installation. Try it on an isolated manager first.

```yaml
gitops:
  resourceRotation:
    enabled: true
```

Keep the alias `site` in Git. For a stack named `demo`, Swarm Deploy now names the config `demo-site-<hash>`. Change the response to `release two` and commit only `default.conf`. After the sync, inspect the service and its tasks.

```sh
docker service inspect demo_web \
  --format '{{range .Spec.TaskTemplate.ContainerSpec.Configs}}{{.ConfigName}}{{end}}'
docker service ps demo_web
```

Check the new suffix and the rollout result. A new config can exist even if a task failed. Automatic cleanup is a separate, opt-in setting.

## Choose who owns a secret

For an encrypted file in Git, use the [age configuration](https://github.com/swarm-deploy/swarm-deploy/blob/master/docs/secrets-rotation.md#age-encrypted-secrets). Keep the identity outside the repository. Rotation uses the encrypted bytes, so re-encrypting unchanged plaintext can trigger a rollout.

If Vault, AWS or Cloud.ru holds the value, use [cloud-secrets](/guides/docker-swarm-secrets/) and an external reference instead. Swarm Deploy leaves external secrets unchanged.
