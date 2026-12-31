# Tijuana Alerta 664
1. Crea un proyecto en supabase.com y ejecuta `supabase/schema.sql` en SQL Editor.
2. Authentication: desactiva el registro público y crea tu usuario.
3. Dale rol: `insert into profiles select id,'admin' from auth.users where email='TU_CORREO';`
4. Copia `.env.example` como `.env` con la URL y la clave anon (nunca la service_role).
5. `npm install` y `npm run dev`. Operaciones está en `/#operaciones`.
6. Publicar: `npm run build` y `firebase deploy --only hosting` (requiere Firebase CLI y `firebase use --add`).

## Antes de abrir al público
- Protege el formulario de reportes contra spam (CAPTCHA y límite de envíos).
- Activa MFA para el personal y prueba los permisos con una cuenta sin rol.
- Publica un aviso de privacidad y aclara que no es un canal oficial mientras no haya convenio.
