from pathlib import Path

from django.contrib.auth.models import User, Group
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Importa usuarios desde un archivo TXT separado por tabulaciones."

    def add_arguments(self, parser):
        parser.add_argument(
            "txt_path",
            type=str,
            help="Ruta del archivo TXT. Ejemplo: imports/usuarios.txt",
        )
        parser.add_argument(
            "--update-passwords",
            action="store_true",
            help="Actualiza la contraseña si el usuario ya existe.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Solo muestra lo que haría, sin guardar cambios.",
        )

    def handle(self, *args, **options):
        txt_path = Path(options["txt_path"])
        update_passwords = options["update_passwords"]
        dry_run = options["dry_run"]

        if not txt_path.exists():
            raise CommandError(f"No existe el archivo: {txt_path}")

        created_count = 0
        updated_count = 0
        skipped_count = 0

        with txt_path.open("r", encoding="utf-8-sig") as file:
            lines = [line.rstrip("\n") for line in file if line.strip()]

        if not lines:
            raise CommandError("El archivo está vacío.")

        headers = [h.strip() for h in lines[0].split("\t")]

        required_headers = [
            "Municipality",
            "Region",
            "Group",
            "USUARIO",
            "CONTRASEÑA",
        ]

        missing = [h for h in required_headers if h not in headers]

        if missing:
            raise CommandError(
                "Faltan columnas obligatorias: " + ", ".join(missing)
            )

        index = {header: headers.index(header) for header in headers}

        for row_number, line in enumerate(lines[1:], start=2):
            columns = [col.strip() for col in line.split("\t")]

            if len(columns) < len(headers):
                self.stdout.write(
                    self.style.WARNING(
                        f"Fila {row_number}: columnas incompletas. Se omite."
                    )
                )
                skipped_count += 1
                continue

            municipality = columns[index["Municipality"]]
            region = columns[index["Region"]]
            group_name = columns[index["Group"]]
            username = columns[index["USUARIO"]]
            password = columns[index["CONTRASEÑA"]]

            if not username or not password:
                self.stdout.write(
                    self.style.WARNING(
                        f"Fila {row_number}: usuario o contraseña vacía. Se omite."
                    )
                )
                skipped_count += 1
                continue

            if not group_name:
                self.stdout.write(
                    self.style.WARNING(
                        f"Fila {row_number}: grupo vacío. Se omite."
                    )
                )
                skipped_count += 1
                continue

            group, _ = Group.objects.get_or_create(name=group_name)

            user = User.objects.filter(username=username).first()

            if user:
                if dry_run:
                    self.stdout.write(
                        f"[DRY-RUN] Usuario existente: {username} | Grupo: {group_name}"
                    )
                else:
                    user.groups.add(group)

                    if update_passwords:
                        user.set_password(password)
                        user.save()

                    updated_count += 1

                    self.stdout.write(
                        self.style.WARNING(
                            f"Actualizado: {username} | Grupo: {group_name}"
                        )
                    )

                continue

            if dry_run:
                created_count += 1
                self.stdout.write(
                    f"[DRY-RUN] Crearía: {username} | Grupo: {group_name} | Municipio: {municipality} | Región: {region}"
                )
                continue

            user = User.objects.create_user(
                username=username,
                password=password,
                is_active=True,
                is_staff=False,
                is_superuser=False,
            )

            user.groups.add(group)

            created_count += 1

            self.stdout.write(
                self.style.SUCCESS(
                    f"Creado: {username} | Grupo: {group_name} | Municipio: {municipality} | Región: {region}"
                )
            )

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("Importación finalizada."))
        self.stdout.write(f"Creados: {created_count}")
        self.stdout.write(f"Actualizados: {updated_count}")
        self.stdout.write(f"Omitidos: {skipped_count}")
