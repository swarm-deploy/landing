---
title: Docker Swarm secrets with cloud-secrets
linkTitle: cloud-secrets
weight: 2
description: Rotate a Docker Swarm secret from Cloud.ru Secret Manager, AWS Secrets Manager or HashiCorp Vault while keeping the same secret name in Compose.
contents: true
---
Docker secrets are immutable. If a password changes upstream, a service needs a new secret reference and new tasks. [cloud-secrets](https://github.com/swarm-deploy/cloud-secrets) runs independently of Swarm Deploy, checks the external version and rolls the affected services onto the replacement. Git stores the reference. The provider holds the value.

[![The Swarm Deploy Secrets view shows provider health, external paths and version IDs for sample data](/screenshots/secrets.webp)](/screenshots/secrets.webp)

The image shows a demo cluster with the [optional controller integration](https://github.com/swarm-deploy/cloud-secrets/blob/master/docs/integrations.md). You can do the entire check below with the Docker CLI.

## Choose a provider

Use **one** of the following setups in a test Swarm. They intentionally produce the same Docker secret, `orders-db-password`. Use a dummy value. Reserve that name for the test and keep provider credentials out of Git. The controller needs manager access to change service specs. Treat access to the Docker socket as privileged.

### Cloud.ru Secret Manager

Create the folders `prod/apps/orders` and a secret called `db-password` in the last folder. Give a dedicated service account read access to [Secret Manager](https://cloud.ru/docs/scsm/ug/index) with `scsm.user`. Create an access key and provision its Key ID and Key Secret as external Docker secrets named `iam_id` and `iam_secret`.

From a manager, use local credential files outside the repository. Skip this step if the Docker secrets are already provisioned.

```sh
docker secret create iam_id /secure/cloudru/key-id
docker secret create iam_secret /secure/cloudru/key-secret
```

Save the following as `cloud-secrets.yaml`. Replace `<version>` with a [published cloud-secrets release](https://github.com/swarm-deploy/cloud-secrets/releases) and `<project-uuid>` with the project ID.

```yaml
version: "3.8"
services:
  cloud-secrets:
    image: swarmdeployorg/cloud-secrets:<version>
    environment:
      CS_PROVIDER: cloudru
      CS_REFRESH_INTERVAL: 1m
      CS_SECRET_NAME_FOLDER_DELIMITER: "-"
      CLOUDRU_PROJECT_ID: "<project-uuid>"
      CLOUDRU_IAM_CLIENT_ID: /run/secrets/iam_id
      CLOUDRU_IAM_CLIENT_SECRET: /run/secrets/iam_secret
      CLOUDRU_ROOT_FOLDER: prod/apps
      CLOUDRU_ROOT_FOLDER_OMIT_PREFIX: "true"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    secrets:
      - iam_id
      - iam_secret
    deploy:
      placement:
        constraints:
          - node.role == manager
secrets:
  iam_id:
    external: true
  iam_secret:
    external: true
```

```sh
docker stack deploy --detach=false -c cloud-secrets.yaml cloud-secrets
```

The controller scans `prod/apps` and its subfolders. Removing the prefix leaves `orders/db-password`. The configured delimiter turns that path into `orders-db-password`. If the prefix stays enabled in the name, look for `prod-apps-orders-db-password` instead. See the [Cloud.ru setup](https://github.com/swarm-deploy/cloud-secrets/blob/master/docs/usage_cloudru.md) for the account and project steps.

### AWS Secrets Manager

Create a JSON secret named `prod/orders` in `eu-central-1` with the key `db-password`. Set the tag `cloud-secrets.extract` to `@all` to export each key separately. Without extraction, cloud-secrets copies the entire JSON document as one secret.

Follow the [AWS setup](https://github.com/swarm-deploy/cloud-secrets/blob/master/docs/usage_aws.md) for the IAM policy and credentials mount. In the AWS stack, use these environment settings.

```yaml
environment:
  CS_PROVIDER: aws
  AWS_REGION: eu-central-1
  AWS_SECRET_PREFIX: prod/
  AWS_SECRET_OMIT_PREFIX: "true"
  AWS_SHARED_CREDENTIALS_FILE: /run/secrets/cloud-secrets-aws-credentials
```

Deploy the AWS stack. Allow several minutes for a new secret to appear in the AWS listing.

### HashiCorp Vault KV v2

Use a KV v2 mount called `prod`. Create a document at `orders` with the key `db-password`. Follow the [Vault AppRole setup](https://github.com/swarm-deploy/cloud-secrets/blob/master/docs/usage_vault.md) to create the policy, mount the RoleID and SecretID as Docker secrets and connect the controller to Vault.

```yaml
environment:
  CS_PROVIDER: vault
  VAULT_ADDR: https://vault.example.com:8200
  VAULT_MOUNT_PATH: prod
  VAULT_AUTH_APPROLE_ROLE_ID: /run/secrets/cloud-secrets-vault-approle-role-id
  VAULT_AUTH_APPROLE_SECRET_ID: /run/secrets/cloud-secrets-vault-approle-secret-id
```

Replace the address with your Vault endpoint and deploy the Vault stack. Each key gets a separate Docker secret. The mount name is omitted.

## Mount the secret

Wait until `docker secret inspect orders-db-password --format '{{.ID}}'` returns an ID. If it is missing, check the provider scope and the controller logs first.

Save this test workload as `orders.yaml`. The container checks that the file has content without printing it.

```yaml
version: "3.8"
services:
  check:
    image: alpine:3.22
    command: ["sh", "-c", "test -s /run/secrets/db_password && exec sleep 86400"]
    secrets:
      - source: orders-db-password
        target: db_password
secrets:
  orders-db-password:
    external: true
```

```sh
docker stack deploy --detach=false -c orders.yaml orders
docker stack services orders
```

For a GitOps stack, commit the same external reference and let Swarm Deploy deploy it. Keep the provider value out of the manifest.

## Verify a rotation

Record the secret ID on the service and its running task. Create a new version of the same upstream secret. Wait for synchronization and rollout, then repeat both commands.

```sh
docker service inspect orders_check \
  --format '{{range .Spec.TaskTemplate.ContainerSpec.Secrets}}{{.SecretID}}{{end}}'
docker service ps orders_check --filter desired-state=running
```

The ID and task should change. The target stays `/run/secrets/db_password`. Check that the service returns to `1/1`. This test verifies delivery. For real credentials, coordinate the change with the system that accepts them and test application access before revoking the old credential.

Remove the test workload with `docker stack rm --detach=false orders`. If the controller was installed only for this test, remove its stack too. External secrets and provider entries remain. Review their consumers before removing any of them.

For files owned by Git, see [config and encrypted secret rotation](/guides/docker-swarm-configs/). The [cloud-secrets architecture](https://github.com/swarm-deploy/cloud-secrets/blob/master/docs/architecture.md) covers version cleanup and service updates.
