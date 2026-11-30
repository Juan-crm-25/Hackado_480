CREATE TABLE "certificado" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"curso_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"curso" text NOT NULL,
	"emitido" timestamp (3) with time zone NOT NULL,
	"firma" text NOT NULL,
	CONSTRAINT "certificado_usuario_curso_unique" UNIQUE("usuario_id","curso_id")
);
--> statement-breakpoint
ALTER TABLE "certificado" ADD CONSTRAINT "certificado_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificado" ADD CONSTRAINT "certificado_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE cascade ON UPDATE no action;