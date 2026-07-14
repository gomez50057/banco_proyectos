from django.db import connection


def lock_identifier_scope(scope):
    if connection.vendor != 'postgresql':
        return
    if not connection.in_atomic_block:
        raise RuntimeError('La generación del identificador requiere una transacción activa.')
    with connection.cursor() as cursor:
        cursor.execute('SELECT pg_advisory_xact_lock(hashtext(%s))', [scope])
