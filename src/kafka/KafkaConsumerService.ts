import { Kafka } from "kafkajs";
import { IdentityLifecycleService } from "../features/identity-lifecycle/identityLifecycle.service";
import { RegistrationService } from "../features/registration/registration.service";
import { AppConfig } from "../types/shared";
import { IdentityEvent } from "./identityEvent.types";

export class KafkaConsumerService {
  private kafka: Kafka;

  constructor(
    private registrationService: RegistrationService,
    private identityLifecycleService: IdentityLifecycleService,
    private config: AppConfig
  ) {
    this.kafka = new Kafka({
      clientId: this.config.kafkaClientId,
      brokers: this.config.kafkaBrokers,
    });
  }

  public async start(): Promise<void> {
    const consumer = this.kafka.consumer({ groupId: this.config.kafkaGroupId });
    const producer = this.kafka.producer();

    await consumer.connect();
    await producer.connect();
    console.log("Connected to Kafka Broker");

    await consumer.subscribe({
      topic: this.config.kafkaTopic,
      fromBeginning: true,
    });

    await consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;

        try {
          const event: IdentityEvent = JSON.parse(message.value.toString());
          const { action, projectId, userId, userName, role, permissions } = event;

          console.log(
            `Processing Kafka Event: [${action}] for user [${userId}] in project [${projectId}]`
          );

          if (action === "REGISTER") {
            await this.registrationService.registerAndEnrollUser({
              projectId,
              userId,
              userName,
              role,
              permissions,
            });
            console.log(
              `Successfully enrolled user ${userId} for project ${projectId}`
            );
          } else if (action === "UPDATE") {
            await this.identityLifecycleService.reissueIdentity({
              projectId,
              userId,
              userName,
              role,
              permissions,
            });
            console.log(
              `Successfully reissued cert for user ${userId} in project ${projectId}`
            );
          } else if (action === "REVOKE") {
            await this.identityLifecycleService.revokeIdentity({
              projectId,
              userId,
            });
            console.log(
              `Successfully revoked user ${userId} for project ${projectId}`
            );
          } else if (action === "DELETE") {
            await this.identityLifecycleService.deleteIdentity({
              projectId,
              userId,
            });
            console.log(
              `Successfully deleted user ${userId} for project ${projectId}`
            );
          }
        } catch (error) {
          console.error("Error processing CA identity sync:", error);

          const errorMessage = error instanceof Error ? error.message : String(error);
          await producer.send({
            topic: this.config.kafkaDlqTopic,
            messages: [
              {
                key: message.key,
                value: JSON.stringify({
                  originalEvent: message.value.toString(),
                  error: errorMessage,
                  failedAt: new Date().toISOString(),
                }),
              },
            ],
          });
        }
      },
    });
  }
}
