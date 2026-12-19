# STEP-108: Mara adds and removes management users (exception to the freeze, agreed 19 Dec)

Today a new manager can only be added by hand in the database. Before the soft launch Mara needs to do it herself.

1. Ajustes → **Usuarios de la dirección**: the list (name, email, added on), **Agregar** (name + email) and **Quitar** (with confirmation).
2. Rules (database, not only the screen): only management can see or change the list; nobody can remove themselves; the last manager can't be removed; emails are stored lowercase and checked.
3. A new manager signs in at /admin with that email (code by email, like today) and sees the whole back office. Note on screen: every manager sees all families, payments, medical forms and IDs, so only people Mara trusts.
4. Demo: works the same with sample users. Live: migration 20270101_admin_users.sql.
