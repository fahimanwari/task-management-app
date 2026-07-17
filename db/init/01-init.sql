--
-- PostgreSQL database dump
--

-- Dumped from database version 18.4 (Ubuntu 18.4-0ubuntu0.26.04.1)
-- Dumped by pg_dump version 18.4 (Ubuntu 18.4-0ubuntu0.26.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action character varying(100) NOT NULL,
    resource_type character varying(50),
    resource_id uuid,
    details jsonb,
    ip_address inet,
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    old_values jsonb,
    new_values jsonb
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type character varying(50) NOT NULL,
    message text NOT NULL,
    message_fa text,
    link text,
    entity_type character varying(50),
    entity_id uuid,
    actor_id uuid,
    read boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    project_id uuid
);


--
-- Name: project_chat_audit_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_chat_audit_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    action character varying(50) NOT NULL,
    actor_id uuid NOT NULL,
    target_user_id uuid,
    "timestamp" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    details jsonb
);


--
-- Name: project_chat_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_chat_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    user_id uuid NOT NULL,
    added_by uuid,
    added_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    removed_at timestamp without time zone,
    is_active boolean DEFAULT true
);


--
-- Name: project_chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_chat_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    user_id uuid NOT NULL,
    content text,
    type character varying(20) DEFAULT 'text'::character varying,
    file_url character varying(500),
    original_filename character varying(255),
    file_size integer,
    mimetype character varying(100),
    reply_to uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    edited_at timestamp without time zone,
    deleted_at timestamp without time zone
);


--
-- Name: project_chat_pins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_chat_pins (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    message_id uuid NOT NULL,
    pinned_by uuid NOT NULL,
    pinned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: project_chats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_chats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: project_member_access; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_member_access (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    user_id uuid NOT NULL,
    access_level character varying(20) NOT NULL,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT project_member_access_access_level_check CHECK (((access_level)::text = ANY ((ARRAY['read_only'::character varying, 'read_write'::character varying])::text[])))
);


--
-- Name: project_memberships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_memberships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid,
    user_id uuid,
    role character varying(50) DEFAULT 'read_only'::character varying NOT NULL,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    created_by uuid,
    status character varying(50) DEFAULT 'active'::character varying,
    archived boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_tokens (
    id integer NOT NULL,
    user_id uuid,
    token character varying(255) NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.refresh_tokens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.refresh_tokens_id_seq OWNED BY public.refresh_tokens.id;


--
-- Name: section_memberships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.section_memberships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    section_id uuid,
    user_id uuid,
    access_level character varying(32) DEFAULT 'read_only'::character varying,
    created_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: sections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sections (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    project_id uuid,
    created_by uuid,
    "order" integer DEFAULT 0,
    status character varying(50) DEFAULT 'active'::character varying,
    archived boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: task_activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    user_id uuid NOT NULL,
    action character varying(50) NOT NULL,
    details jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: task_attachments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    user_id uuid NOT NULL,
    filename character varying(255) NOT NULL,
    original_name character varying(255),
    file_path character varying(500),
    file_size integer,
    mime_type character varying(100),
    url character varying(500) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: task_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    user_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    section_id uuid,
    assigned_to uuid,
    created_by uuid NOT NULL,
    status character varying(50) DEFAULT 'todo'::character varying,
    priority character varying(20) DEFAULT 'medium'::character varying,
    due_date timestamp without time zone,
    archived boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "position" integer DEFAULT 0
);


--
-- Name: user_notification_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_notification_settings (
    user_id uuid NOT NULL,
    task_assigned boolean DEFAULT true NOT NULL,
    task_status boolean DEFAULT true NOT NULL,
    task_comment boolean DEFAULT true NOT NULL,
    deadline_soon boolean DEFAULT true NOT NULL,
    deadline_overdue boolean DEFAULT true NOT NULL,
    project_changes boolean DEFAULT true NOT NULL,
    section_changes boolean DEFAULT true NOT NULL,
    email_enabled boolean DEFAULT true NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    username character varying(100) NOT NULL,
    password character varying(255) NOT NULL,
    email character varying(255),
    first_name character varying(255),
    last_name character varying(255),
    avatar character varying(500),
    bio text,
    phone character varying(50),
    department character varying(255),
    "position" character varying(255),
    location character varying(255),
    website character varying(255),
    social_links jsonb,
    preferences jsonb,
    status character varying(20) DEFAULT 'active'::character varying,
    last_login timestamp without time zone,
    employee_id character varying(50),
    job_description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    reset_password_token character varying(255),
    reset_password_expires timestamp without time zone,
    notification_prefs jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('public.refresh_tokens_id_seq'::regclass);


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.audit_logs (id, user_id, action, resource_type, resource_id, details, ip_address, user_agent, created_at, old_values, new_values) FROM stdin;
776ce00f-c1a1-4fd2-a2e4-23cb14de932f	ef4c534e-c2b2-4ff2-8794-76861bf7749d	SECTION_MEMBERSHIP_ASSIGNED	section	2c1669ae-a0e2-4416-b93b-ceb87a92cf82	{"role": "read_write", "assigned_at": "2026-07-08T18:14:36.701Z", "assigned_by": "su-admin", "assigned_user_id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d"}	127.0.0.1	test	2026-07-08 14:14:36.797952	\N	\N
a0a5af17-5e08-44fc-8678-293b645338ab	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	dff9a1fe-b962-46d0-a6e8-1556b66118bb	\N	192.168.0.106	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-10 12:51:23.607992	\N	{"role": "project_admin", "assigned_at": "2026-07-10T16:51:23.607Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
a3690786-7254-4803-8195-49b3f5cf60a8	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	3f92cc79-8d50-49af-a51e-cd42e2cfd153	\N	::ffff:192.168.0.106	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-10 13:01:10.175215	\N	{"role": "project_admin", "assigned_at": "2026-07-10T17:01:10.172Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
a93e0281-0f03-4919-8cdd-f118600179f9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	81867603-0acb-4a3a-8111-33af92a65c0d	\N	::ffff:192.168.0.106	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-10 13:21:55.172652	\N	{"role": "project_admin", "assigned_at": "2026-07-10T17:21:55.171Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
db44f7cc-da4a-49b0-a1d7-7a748b54aae9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	81867603-0acb-4a3a-8111-33af92a65c0d	\N	::ffff:192.168.0.106	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-10 13:23:46.370052	\N	{"role": "project_admin", "assigned_at": "2026-07-10T17:23:46.369Z", "assigned_by": "su-admin", "assigned_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}
3443950c-d5eb-4500-948e-4a40660cf85b	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	\N	::ffff:192.168.0.106	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-10 15:41:38.571827	\N	{"role": "project_admin", "assigned_at": "2026-07-10T19:41:38.570Z", "assigned_by": "su-admin", "assigned_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}
8f025c7f-2b1e-493f-8387-dd6364457006	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	4f6fdb0f-b63c-4279-9372-426b5a9ca356	\N	::1	curl/8.18.0	2026-07-10 15:52:29.910433	\N	{"role": "project_admin", "assigned_at": "2026-07-10T19:52:29.908Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
eb8a9ee5-3874-448e-ad60-4837fbb6b886	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	\N	::1	curl/8.18.0	2026-07-10 16:07:20.579364	\N	{"role": "project_admin", "assigned_at": "2026-07-10T20:07:20.577Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
8c269407-1557-455c-8110-87120b22d0b2	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_REMOVED	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	\N	::1	curl/8.18.0	2026-07-10 16:07:41.257654	{"role": "project_admin", "removed_at": "2026-07-10T20:07:41.256Z", "removed_by": "su-admin", "removed_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}	\N
bce7e433-bd27-423c-b6b8-de211f0d60fa	ef4c534e-c2b2-4ff2-8794-76861bf7749d	SECTION_MEMBERSHIP_ASSIGNED	section	d8fed1ef-f9e3-448d-b29d-9b9f0ea9b32a	\N	::ffff:10.50.50.254	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-11 02:55:49.400277	\N	{"role": "read_only", "assigned_at": "2026-07-11T06:55:49.398Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
08497a50-f26a-479d-a8b8-f7dd455038a6	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	::ffff:127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-11 07:52:42.8399	\N	{"role": "project_admin", "assigned_at": "2026-07-11T11:52:42.839Z", "assigned_by": "su-admin", "assigned_user_id": "4a746887-f6ff-4433-af2a-b040650769ff"}
de68e950-5c18-4480-b243-6396ed7e3324	ef4c534e-c2b2-4ff2-8794-76861bf7749d	SECTION_MEMBERSHIP_ASSIGNED	section	a1c2e0c0-bd55-431c-af54-174680cc92ca	\N	::ffff:127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-11 07:55:05.264724	\N	{"role": "read_write", "assigned_at": "2026-07-11T11:55:05.263Z", "assigned_by": "su-admin", "assigned_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}
3c1b0d1b-65ef-4857-9fcc-bf54faf2c8ab	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	::1	curl/8.18.0	2026-07-11 11:34:51.422994	\N	{"role": "project_read_write", "assigned_at": "2026-07-11T15:34:51.420Z", "assigned_by": "su-admin", "assigned_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}
f50be0e2-5907-4243-94c3-61b6e775dae0	4a746887-f6ff-4433-af2a-b040650769ff	PROJECT_MEMBERSHIP_UPDATED	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	::1	curl/8.18.0	2026-07-11 11:36:55.912776	{"user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb", "old_value": "project_read_write", "updated_at": "2026-07-11T15:36:55.911Z", "updated_by": "ali"}	{"user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb", "new_value": "project_read_only", "updated_at": "2026-07-11T15:36:55.911Z", "updated_by": "ali"}
fb7688d4-c134-4354-ad56-23e105ed9722	4a746887-f6ff-4433-af2a-b040650769ff	PROJECT_MEMBERSHIP_REMOVED	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	::1	curl/8.18.0	2026-07-11 11:36:56.929175	{"role": "project_member", "removed_at": "2026-07-11T15:36:56.928Z", "removed_by": "ali", "removed_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}	\N
d8b79641-26f0-48f5-9bec-12d3ea3149df	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	::1	curl/8.18.0	2026-07-11 11:55:52.814661	\N	{"role": "project_read_write", "assigned_at": "2026-07-11T15:55:52.810Z", "assigned_by": "su-admin", "assigned_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}
8c123491-6596-4d28-a090-ee4fec03e8e7	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_REMOVED	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	::1	curl/8.18.0	2026-07-11 11:55:54.545697	{"role": "project_member", "removed_at": "2026-07-11T15:55:54.544Z", "removed_by": "su-admin", "removed_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}	\N
2a72f6bb-79c0-466a-bf0f-b2fa1f30339b	ef4c534e-c2b2-4ff2-8794-76861bf7749d	PROJECT_MEMBERSHIP_ASSIGNED	project	aba04de4-640f-41f9-acd3-ac4417082c6c	\N	::ffff:127.0.0.1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-11 12:00:42.957274	\N	{"role": "project_read_only", "assigned_at": "2026-07-11T16:00:42.956Z", "assigned_by": "su-admin", "assigned_user_id": "2fdbf5ac-23db-496d-a314-855f4cdccceb"}
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, type, message, message_fa, link, entity_type, entity_id, actor_id, read, created_at, project_id) FROM stdin;
e639919f-a76a-443f-a4be-86300d0bbe27	4a746887-f6ff-4433-af2a-b040650769ff	assignment	su-admin assigned you the task "Test notification"	su-admin تسک «تست اعلان» را به شما محول کرد	/notifications	task	\N	\N	t	2026-07-10 13:47:11.445678	\N
c09542ab-c38f-46fd-87b7-41fb4d43daa8	2fdbf5ac-23db-496d-a314-855f4cdccceb	assignment	ali assigned you the task "taskkkkkkkkkkkkk"	ali تسک «taskkkkkkkkkkkkk» را به شما محول کرد	/sections/cd60d956-470b-4f2d-95f6-910411568c2a/tasks	task	16c83267-4197-494b-aa6b-4798a423876f	4a746887-f6ff-4433-af2a-b040650769ff	t	2026-07-10 13:51:46.340304	\N
076bf333-02de-47b5-a693-4d44e69a5129	4a746887-f6ff-4433-af2a-b040650769ff	other	baba changed status of "taskkkkkkkkkkkkk" to in_progress	baba وضعیت تسک «taskkkkkkkkkkkkk» را به «در حال انجام» تغییر داد	/sections/cd60d956-470b-4f2d-95f6-910411568c2a/tasks	task	16c83267-4197-494b-aa6b-4798a423876f	2fdbf5ac-23db-496d-a314-855f4cdccceb	t	2026-07-10 13:52:41.77265	\N
e21e8216-6594-4e27-a146-8a2fdf584626	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin created section "notification test section" in project "bbc"	su-admin بخش «notification test section» را در پروژه «bbc» ایجاد کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/sections	section	af70b5ae-a095-4726-ac1e-87187847762c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:06:49.797886	\N
07e3d046-940d-42d1-98a8-2318e1bc2934	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin created section "notification test section" in project "bbc"	su-admin بخش «notification test section» را در پروژه «bbc» ایجاد کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/sections	section	af70b5ae-a095-4726-ac1e-87187847762c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:06:49.839151	\N
af7e1a58-cf79-48d8-8c25-136ee8905760	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin deleted section "notification test section"	su-admin بخش «notification test section» را حذف کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/sections	section	af70b5ae-a095-4726-ac1e-87187847762c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:07:13.268516	\N
d755cc00-9a63-407e-a759-9fd96dc41d0a	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin deleted section "notification test section"	su-admin بخش «notification test section» را حذف کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/sections	section	af70b5ae-a095-4726-ac1e-87187847762c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:07:13.268841	\N
837d4291-573a-4d4d-a2c8-0513346799ec	4a746887-f6ff-4433-af2a-b040650769ff	mention	su-admin mentioned you in the chat of project "bbc"	su-admin در چت پروژه «bbc» از شما نام برد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/chat	chat_message	b1602d10-1019-47c5-a4a5-07a307836fc8	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:19:38.789777	\N
c9636428-1ec9-41c2-b64c-bb2c624bb699	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin updated project "bbc"	su-admin پروژه «bbc» را ویرایش کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/details	project	81867603-0acb-4a3a-8111-33af92a65c0d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:20:03.531311	\N
840d3b66-cc63-4cc9-970c-df9f7022fde4	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin updated project "bbc"	su-admin پروژه «bbc» را ویرایش کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/details	project	81867603-0acb-4a3a-8111-33af92a65c0d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:20:03.923678	\N
8eec2169-89ca-4199-aacf-73977195d1c8	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin updated project "bbc"	su-admin پروژه «bbc» را ویرایش کرد	/projects/81867603-0acb-4a3a-8111-33af92a65c0d/details	project	81867603-0acb-4a3a-8111-33af92a65c0d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 14:20:03.924875	\N
a7b38441-28a3-47f6-927a-da57ad5f5112	2fdbf5ac-23db-496d-a314-855f4cdccceb	comment	ali commented on "taskkkkkkkkkkkkk"	ali روی تسک «taskkkkkkkkkkkkk» نظر گذاشت	/sections/cd60d956-470b-4f2d-95f6-910411568c2a/tasks	task	16c83267-4197-494b-aa6b-4798a423876f	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-10 14:32:59.496177	\N
6116377e-4adc-4ac1-9aad-c9171ed63ae3	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	ali created task "due date persistence test" in section "sectionnnnnnnnn"	ali تسک «due date persistence test» را در بخش «sectionnnnnnnnn» ایجاد کرد	/sections/cd60d956-470b-4f2d-95f6-910411568c2a/tasks	task	a95e252f-e56e-4539-afc6-59ab66f6df24	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-10 15:31:01.0683	\N
37153e6a-8cc3-4074-90b1-e0b356e933db	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	ali updated task "due date persistence test EDITED"	ali تسک «due date persistence test EDITED» را ویرایش کرد	/sections/cd60d956-470b-4f2d-95f6-910411568c2a/tasks	task	a95e252f-e56e-4539-afc6-59ab66f6df24	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-10 15:31:01.194619	\N
cafaa6da-c0c3-4c3c-bcfc-9083c7702e66	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	ali deleted task "due date persistence test EDITED"	ali تسک «due date persistence test EDITED» را حذف کرد	/sections/cd60d956-470b-4f2d-95f6-910411568c2a/tasks	task	a95e252f-e56e-4539-afc6-59ab66f6df24	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-10 15:31:01.461092	\N
28a6e894-2a6e-470d-9138-e8c645e812c8	2fdbf5ac-23db-496d-a314-855f4cdccceb	assignment	You were assigned as Project Admin of "vvb"	شما به عنوان مدیر پروژه «vvb» تعیین شدید	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/details	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:41:38.587051	\N
c72fbc43-f01f-4428-ab8c-d5688b99b9fb	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin created section "sectionnnnnnnnn" in project "vvb"	su-admin بخش «sectionnnnnnnnn» را در پروژه «vvb» ایجاد کرد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/sections	section	3d0919c6-9e0a-415e-bf69-eaaa87d8416c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:42:43.370609	\N
a24bf49e-d897-4abb-be66-ee0b7cac05ef	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin created task "sectionnnn" in section "sectionnnnnnnnn"	su-admin تسک «sectionnnn» را در بخش «sectionnnnnnnnn» ایجاد کرد	/sections/3d0919c6-9e0a-415e-bf69-eaaa87d8416c/tasks	task	15533b9c-0ced-449c-be88-13598f145c19	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:43:37.838696	\N
86c63a76-cc52-4afa-99f8-2bf772fe927d	2fdbf5ac-23db-496d-a314-855f4cdccceb	comment	su-admin commented on "sectionnnn"	su-admin روی تسک «sectionnnn» نظر گذاشت	/sections/3d0919c6-9e0a-415e-bf69-eaaa87d8416c/tasks	task	15533b9c-0ced-449c-be88-13598f145c19	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:44:24.886996	\N
b17dc0d0-0273-4507-9280-1e983dd70d90	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin attached "openvpn.txt" to task "sectionnnn"	su-admin فایل «openvpn.txt» را به تسک «sectionnnn» پیوست کرد	/sections/3d0919c6-9e0a-415e-bf69-eaaa87d8416c/tasks	task	15533b9c-0ced-449c-be88-13598f145c19	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:44:40.546749	\N
5c078f61-5bf4-46a9-9a0c-13990e7b13eb	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin changed status of "sectionnnn" to in_progress	su-admin وضعیت تسک «sectionnnn» را به «در حال انجام» تغییر داد	/sections/3d0919c6-9e0a-415e-bf69-eaaa87d8416c/tasks	task	15533b9c-0ced-449c-be88-13598f145c19	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:44:50.602335	\N
ac68150f-fe7a-42cc-9169-f67d32552285	4a746887-f6ff-4433-af2a-b040650769ff	assignment	You were assigned as Project Admin of "notif e2e temp"	شما به عنوان مدیر پروژه «notif e2e temp» تعیین شدید	/projects/4f6fdb0f-b63c-4279-9372-426b5a9ca356/details	project	4f6fdb0f-b63c-4279-9372-426b5a9ca356	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 15:52:29.921314	\N
0bd6a229-ab17-4c29-af02-059c634541a4	4a746887-f6ff-4433-af2a-b040650769ff	assignment	You were assigned as Project Admin of "vvb"	شما به عنوان مدیر پروژه «vvb» تعیین شدید	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/details	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 16:07:20.586993	80b9bc2e-65a2-4840-8ca4-aaed1406300e
f1e5bc1b-f807-47d2-b6a5-0b3e8a3cfea8	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	ali became Project Admin of "vvb"	ali به عنوان مدیر پروژه «vvb» اضافه شد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/details	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 16:07:20.603637	80b9bc2e-65a2-4840-8ca4-aaed1406300e
89841de9-bfda-4c7d-a6ed-d6f45570f02a	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	ali created section "grouping test section" in project "vvb"	ali بخش «grouping test section» را در پروژه «vvb» ایجاد کرد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/sections	section	8518bb2d-e50b-42e4-8c8c-d38d1e8c6ad6	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-10 16:07:21.864432	80b9bc2e-65a2-4840-8ca4-aaed1406300e
f8414beb-3a3c-47f2-b1eb-ea4fccf9990c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	ali created section "visibility test" in project "notif e2e temp"	ali بخش «visibility test» را در پروژه «notif e2e temp» ایجاد کرد	/projects/4f6fdb0f-b63c-4279-9372-426b5a9ca356/sections	section	141d14c4-c2cb-4209-a943-098c567d17e5	4a746887-f6ff-4433-af2a-b040650769ff	t	2026-07-10 15:52:31.51773	\N
d94c40d0-fbc1-41b4-a0aa-3d4bff4c9f94	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin deleted section "grouping test section"	su-admin بخش «grouping test section» را حذف کرد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/sections	section	8518bb2d-e50b-42e4-8c8c-d38d1e8c6ad6	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 16:07:41.185143	80b9bc2e-65a2-4840-8ca4-aaed1406300e
eb1616fa-5f44-4d74-b63e-5f0466f74ab8	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin deleted section "grouping test section"	su-admin بخش «grouping test section» را حذف کرد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/sections	section	8518bb2d-e50b-42e4-8c8c-d38d1e8c6ad6	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 16:07:41.186021	80b9bc2e-65a2-4840-8ca4-aaed1406300e
b37e68c4-2437-47a8-bb99-6b3e0b3c68c1	4a746887-f6ff-4433-af2a-b040650769ff	other	You were removed as Project Admin of "vvb"	شما از مدیریت پروژه «vvb» حذف شدید	/projects	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 16:07:41.262769	80b9bc2e-65a2-4840-8ca4-aaed1406300e
2451dbf6-1795-468d-a011-8c0bcc86d92d	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin removed ali from admins of "vvb"	su-admin کاربر ali را از مدیران پروژه «vvb» حذف کرد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/details	project	80b9bc2e-65a2-4840-8ca4-aaed1406300e	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-10 16:07:41.274538	80b9bc2e-65a2-4840-8ca4-aaed1406300e
8be2407a-002d-4e05-97db-c110c8ddd739	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	ali created section "grouping test section" in project "vvb"	ali بخش «grouping test section» را در پروژه «vvb» ایجاد کرد	/projects/80b9bc2e-65a2-4840-8ca4-aaed1406300e/sections	section	8518bb2d-e50b-42e4-8c8c-d38d1e8c6ad6	4a746887-f6ff-4433-af2a-b040650769ff	t	2026-07-10 16:07:21.866055	80b9bc2e-65a2-4840-8ca4-aaed1406300e
cde9ad5b-4828-4334-b10d-78608fddd578	4a746887-f6ff-4433-af2a-b040650769ff	assignment	You were given read_only access to section "bakhash"	دسترسی فقط خواندن به بخش «bakhash» به شما داده شد	/sections/d8fed1ef-f9e3-448d-b29d-9b9f0ea9b32a/tasks	section	d8fed1ef-f9e3-448d-b29d-9b9f0ea9b32a	ef4c534e-c2b2-4ff2-8794-76861bf7749d	t	2026-07-11 02:55:49.408637	87661db2-b307-405a-a304-02134f471af7
3ed4b0b3-0998-4420-8637-ca4db4b28cd6	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin updated task "tasknew"	su-admin تسک «tasknew» را ویرایش کرد	/sections/d8fed1ef-f9e3-448d-b29d-9b9f0ea9b32a/tasks	task	f4e5d4ee-81ba-4317-a861-0e92f1f1168e	ef4c534e-c2b2-4ff2-8794-76861bf7749d	t	2026-07-11 02:58:54.786581	87661db2-b307-405a-a304-02134f471af7
4439b65d-9c5b-4039-96b1-4859d0ee20d8	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created project "own action log test"	su-admin پروژه «own action log test» را ایجاد کرد	/projects/8dafbb05-db37-4ed5-8d44-70eb6f450d44/details	project	8dafbb05-db37-4ed5-8d44-70eb6f450d44	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:07:44.888228	8dafbb05-db37-4ed5-8d44-70eb6f450d44
c8a04731-eee7-4ee8-8c3b-514aec5dd632	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created section "own section" in project "own action log test"	su-admin بخش «own section» را در پروژه «own action log test» ایجاد کرد	/projects/8dafbb05-db37-4ed5-8d44-70eb6f450d44/sections	section	86730963-d999-4d79-8bb2-277b75576d7f	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:07:44.990201	8dafbb05-db37-4ed5-8d44-70eb6f450d44
544dfae2-76b2-45df-9ac5-2a97b7a2d781	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin deleted project "own action log test"	su-admin پروژه «own action log test» را حذف کرد	/projects	project	8dafbb05-db37-4ed5-8d44-70eb6f450d44	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:07:45.096638	8dafbb05-db37-4ed5-8d44-70eb6f450d44
fc5e3457-c200-40da-a9fd-52c2c3de8e53	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin deleted project "saman"	su-admin پروژه «saman» را حذف کرد	/projects	project	87661db2-b307-405a-a304-02134f471af7	ef4c534e-c2b2-4ff2-8794-76861bf7749d	t	2026-07-11 03:07:40.410761	87661db2-b307-405a-a304-02134f471af7
047682d2-9ee3-4e3d-be67-a380b04697df	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created project "bbc"	su-admin پروژه «bbc» را ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:07:57.909288	e85aaead-6747-4b21-9e20-ca3471e0bc63
30d40033-6cb9-48ec-9f1d-b7597146b553	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created section "sectionnnnnnnnn" in project "bbc"	su-admin بخش «sectionnnnnnnnn» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	a1c2e0c0-bd55-431c-af54-174680cc92ca	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:08:22.447422	e85aaead-6747-4b21-9e20-ca3471e0bc63
1002dffe-e451-415b-8771-85c7df87feed	ef4c534e-c2b2-4ff2-8794-76861bf7749d	assignment	su-admin assigned you the task "wwwswsw"	su-admin تسک «wwwswsw» را به شما محول کرد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:08:59.789249	e85aaead-6747-4b21-9e20-ca3471e0bc63
53a99014-3da1-4bcc-a908-901fdfb0b6f5	ef4c534e-c2b2-4ff2-8794-76861bf7749d	comment	su-admin commented on "wwwswsw"	su-admin روی تسک «wwwswsw» نظر گذاشت	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:09:29.066266	e85aaead-6747-4b21-9e20-ca3471e0bc63
c891242d-81ea-4361-9acd-9fd2574780a9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	comment	su-admin commented on "wwwswsw"	su-admin روی تسک «wwwswsw» نظر گذاشت	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:09:31.751975	e85aaead-6747-4b21-9e20-ca3471e0bc63
009a5cdf-fc3c-400d-b09e-43761ff6e0ec	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin attached "openvpn.txt" to task "wwwswsw"	su-admin فایل «openvpn.txt» را به تسک «wwwswsw» پیوست کرد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:09:38.03391	e85aaead-6747-4b21-9e20-ca3471e0bc63
52e1aa5e-6594-4c1a-a842-d57d115df147	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created task "شسیشسیسی" in section "sectionnnnnnnnn"	su-admin تسک «شسیشسیسی» را در بخش «sectionnnnnnnnn» ایجاد کرد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:27:59.177277	e85aaead-6747-4b21-9e20-ca3471e0bc63
c0e73e35-f9be-4b62-948b-fca50eb9b217	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created task "كطٓكٓ" in section "sectionnnnnnnnn"	su-admin تسک «كطٓكٓ» را در بخش «sectionnnnnnnnn» ایجاد کرد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	ed9c2cd2-da90-4e01-92ec-f350c0df1413	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 03:33:32.327348	e85aaead-6747-4b21-9e20-ca3471e0bc63
e5268f1e-4ec7-41e5-a4f6-ab04974093a9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created project "Zarif"	su-admin پروژه «Zarif» را ایجاد کرد	/projects/41783dc3-89c9-4a6b-9dc3-dec72b6a77ad/details	project	41783dc3-89c9-4a6b-9dc3-dec72b6a77ad	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 06:21:51.33443	41783dc3-89c9-4a6b-9dc3-dec72b6a77ad
06b78281-5659-445e-afe0-404ac7d2888c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin deleted project "Zarif"	su-admin پروژه «Zarif» را حذف کرد	/projects	project	41783dc3-89c9-4a6b-9dc3-dec72b6a77ad	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 06:24:00.469475	41783dc3-89c9-4a6b-9dc3-dec72b6a77ad
40046ea6-dcdd-4055-94dc-911e33518cc5	4a746887-f6ff-4433-af2a-b040650769ff	assignment	You were assigned as Project Admin of "bbc"	شما به عنوان مدیر پروژه «bbc» تعیین شدید	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:52:42.848113	e85aaead-6747-4b21-9e20-ca3471e0bc63
31bff08c-0b48-4a33-888e-9148db51f234	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	ali became Project Admin of "bbc"	ali به عنوان مدیر پروژه «bbc» اضافه شد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:52:42.863222	e85aaead-6747-4b21-9e20-ca3471e0bc63
ebd46e3e-1f10-4137-9137-8c4a70a6bc2f	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin created section "section" in project "bbc"	su-admin بخش «section» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	6c8eea76-15d6-4cc3-94d3-c45c16e52642	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:53:45.935481	e85aaead-6747-4b21-9e20-ca3471e0bc63
30b8e38b-d691-466f-a77c-a55cfcdb90c5	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created section "section" in project "bbc"	su-admin بخش «section» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	6c8eea76-15d6-4cc3-94d3-c45c16e52642	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:53:45.982941	e85aaead-6747-4b21-9e20-ca3471e0bc63
b44ca6d2-4480-4f90-8987-37e56b9f5ee2	2fdbf5ac-23db-496d-a314-855f4cdccceb	assignment	You were given read_write access to section "sectionnnnnnnnn"	دسترسی خواندن و نوشتن به بخش «sectionnnnnnnnn» به شما داده شد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	section	a1c2e0c0-bd55-431c-af54-174680cc92ca	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:55:05.274034	e85aaead-6747-4b21-9e20-ca3471e0bc63
6fb6d9f7-4b61-42a6-9988-f612997bfc49	4a746887-f6ff-4433-af2a-b040650769ff	other	baba was added to section "sectionnnnnnnnn" (read_write)	baba به بخش «sectionnnnnnnnn» اضافه شد (خواندن و نوشتن)	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	a1c2e0c0-bd55-431c-af54-174680cc92ca	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:55:05.292964	e85aaead-6747-4b21-9e20-ca3471e0bc63
c7a204ed-f26a-4b77-a828-db0ef2ba2eca	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	baba was added to section "sectionnnnnnnnn" (read_write)	baba به بخش «sectionnnnnnnnn» اضافه شد (خواندن و نوشتن)	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	a1c2e0c0-bd55-431c-af54-174680cc92ca	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:55:05.295902	e85aaead-6747-4b21-9e20-ca3471e0bc63
94f8f4c3-5f01-419a-810d-d6a783a34165	4a746887-f6ff-4433-af2a-b040650769ff	assignment	su-admin assigned you the task "حل مشکلات شمسی فروشگاه"	su-admin تسک «حل مشکلات شمسی فروشگاه» را به شما محول کرد	/sections/6c8eea76-15d6-4cc3-94d3-c45c16e52642/tasks	task	fe50cc15-190f-4463-a728-9e516fde5419	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:58:45.728454	e85aaead-6747-4b21-9e20-ca3471e0bc63
531d8655-cf1a-4f06-abf6-dc912caede15	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created task "حل مشکلات شمسی فروشگاه" in section "section"	su-admin تسک «حل مشکلات شمسی فروشگاه» را در بخش «section» ایجاد کرد	/sections/6c8eea76-15d6-4cc3-94d3-c45c16e52642/tasks	task	fe50cc15-190f-4463-a728-9e516fde5419	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:58:45.741591	e85aaead-6747-4b21-9e20-ca3471e0bc63
a3800fa8-c20a-420b-8d3e-97d3b3bab8eb	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin changed status of "شسیشسیسی" to in_progress	su-admin وضعیت تسک «شسیشسیسی» را به «در حال انجام» تغییر داد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:59:49.855692	e85aaead-6747-4b21-9e20-ca3471e0bc63
edaec676-12d3-431d-9981-d56322d59d3d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin changed status of "شسیشسیسی" to in_progress	su-admin وضعیت تسک «شسیشسیسی» را به «در حال انجام» تغییر داد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 07:59:49.890269	e85aaead-6747-4b21-9e20-ca3471e0bc63
65f7528d-9fb2-4b84-9b81-5abf2f78cfd5	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin changed status of "شسیشسیسی" to done	su-admin وضعیت تسک «شسیشسیسی» را به «انجام شده» تغییر داد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 08:00:02.579167	e85aaead-6747-4b21-9e20-ca3471e0bc63
7bd4ba8a-6785-4d86-8de8-125eea306ba0	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin changed status of "شسیشسیسی" to done	su-admin وضعیت تسک «شسیشسیسی» را به «انجام شده» تغییر داد	/sections/a1c2e0c0-bd55-431c-af54-174680cc92ca/tasks	task	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 08:00:02.58069	e85aaead-6747-4b21-9e20-ca3471e0bc63
1277b12f-7f31-46ed-8731-1aeeeb5d4f8b	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin changed status of "حل مشکلات شمسی فروشگاه" to done	su-admin وضعیت تسک «حل مشکلات شمسی فروشگاه» را به «انجام شده» تغییر داد	/sections/6c8eea76-15d6-4cc3-94d3-c45c16e52642/tasks	task	fe50cc15-190f-4463-a728-9e516fde5419	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 08:00:09.46066	e85aaead-6747-4b21-9e20-ca3471e0bc63
1cb8fac7-054d-4d1c-b237-3bd43a15bfd9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin changed status of "حل مشکلات شمسی فروشگاه" to done	su-admin وضعیت تسک «حل مشکلات شمسی فروشگاه» را به «انجام شده» تغییر داد	/sections/6c8eea76-15d6-4cc3-94d3-c45c16e52642/tasks	task	fe50cc15-190f-4463-a728-9e516fde5419	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 08:00:09.468056	e85aaead-6747-4b21-9e20-ca3471e0bc63
6fe1b092-3248-46e1-bb4a-5052891f0ff6	2fdbf5ac-23db-496d-a314-855f4cdccceb	assignment	You were given read_write access to ALL sections of project "bbc" (current and future)	دسترسی خواندن و نوشتن به تمام بخش‌های پروژه «bbc» (فعلی و آینده) به شما داده شد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:34:51.433504	e85aaead-6747-4b21-9e20-ca3471e0bc63
ef3914f4-e1ac-405e-8e61-004742025f76	4a746887-f6ff-4433-af2a-b040650769ff	other	baba was given project-wide read_write access to "bbc"	baba دسترسی خواندن و نوشتن در سطح پروژه «bbc» گرفت	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:34:51.453342	e85aaead-6747-4b21-9e20-ca3471e0bc63
c8aba9b5-65d0-4dbb-8662-7b659840816b	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	baba was given project-wide read_write access to "bbc"	baba دسترسی خواندن و نوشتن در سطح پروژه «bbc» گرفت	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:34:51.457693	e85aaead-6747-4b21-9e20-ca3471e0bc63
2d2eb5d5-5306-48b5-ba8f-7c4e130f974f	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin created section "روز ۲۰ سرطان ۱۴۰۵" in project "bbc"	su-admin بخش «روز ۲۰ سرطان ۱۴۰۵» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	9e939eda-bd3d-45f7-871c-d4a18e72bcff	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:36:14.649482	e85aaead-6747-4b21-9e20-ca3471e0bc63
3ffb30a5-f946-497f-93f5-f3414b962d8c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created section "روز ۲۰ سرطان ۱۴۰۵" in project "bbc"	su-admin بخش «روز ۲۰ سرطان ۱۴۰۵» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	9e939eda-bd3d-45f7-871c-d4a18e72bcff	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:36:14.699686	e85aaead-6747-4b21-9e20-ca3471e0bc63
803813b5-da44-4e07-a5bf-005e4c881208	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin created section "روز ۲۰ سرطان ۱۴۰۵" in project "bbc"	su-admin بخش «روز ۲۰ سرطان ۱۴۰۵» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	9e939eda-bd3d-45f7-871c-d4a18e72bcff	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:36:14.729294	e85aaead-6747-4b21-9e20-ca3471e0bc63
4406c7ac-c631-4cca-a93b-7628d95e3bad	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	Your project-wide access to "bbc" changed to read_only	دسترسی شما در سطح پروژه «bbc» به «فقط خواندن» تغییر کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-11 11:36:55.932045	e85aaead-6747-4b21-9e20-ca3471e0bc63
9c3f555d-a9ee-442f-9694-4ef27025b495	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	Your project-wide access to "bbc" was removed	دسترسی شما در سطح پروژه «bbc» حذف شد	/projects	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-11 11:36:56.934656	e85aaead-6747-4b21-9e20-ca3471e0bc63
1e6270f5-4adc-4786-9ad3-f30278870da7	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	ali removed baba's project-wide access to "bbc"	ali دسترسی سطح پروژه baba را از «bbc» حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	4a746887-f6ff-4433-af2a-b040650769ff	f	2026-07-11 11:36:57.002828	e85aaead-6747-4b21-9e20-ca3471e0bc63
7035b431-04e6-4e17-9bbb-cfe640e98bb3	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin deleted section "روز ۲۰ سرطان ۱۴۰۵"	su-admin بخش «روز ۲۰ سرطان ۱۴۰۵» را حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	9e939eda-bd3d-45f7-871c-d4a18e72bcff	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:37:34.999261	e85aaead-6747-4b21-9e20-ca3471e0bc63
e67123ae-51d1-42b9-a4a1-cf497cc52ebf	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin deleted section "روز ۲۰ سرطان ۱۴۰۵"	su-admin بخش «روز ۲۰ سرطان ۱۴۰۵» را حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	9e939eda-bd3d-45f7-871c-d4a18e72bcff	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:37:35.0441	e85aaead-6747-4b21-9e20-ca3471e0bc63
eb4a5ede-183b-4a7c-80f4-8a83db012b9f	2fdbf5ac-23db-496d-a314-855f4cdccceb	assignment	You were given read_write access to ALL sections of project "bbc" (current and future)	دسترسی خواندن و نوشتن به تمام بخش‌های پروژه «bbc» (فعلی و آینده) به شما داده شد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:52.837748	e85aaead-6747-4b21-9e20-ca3471e0bc63
b762e2c3-2d2c-4ca7-a92f-0f5e25963c6c	4a746887-f6ff-4433-af2a-b040650769ff	other	baba was given project-wide read_write access to "bbc"	baba دسترسی خواندن و نوشتن در سطح پروژه «bbc» گرفت	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:52.894664	e85aaead-6747-4b21-9e20-ca3471e0bc63
1b75d475-efa0-4a2d-b4a1-961227069298	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	baba was given project-wide read_write access to "bbc"	baba دسترسی خواندن و نوشتن در سطح پروژه «bbc» گرفت	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:52.900262	e85aaead-6747-4b21-9e20-ca3471e0bc63
049be730-2aca-4061-a7c2-a9bc0a963d36	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin created section "تست وراثت روزانه" in project "bbc"	su-admin بخش «تست وراثت روزانه» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	110159f3-2b4f-485c-961d-bb62d8d3626d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:53.296452	e85aaead-6747-4b21-9e20-ca3471e0bc63
a8f450de-8208-4665-a8b2-b297a38eb066	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created section "تست وراثت روزانه" in project "bbc"	su-admin بخش «تست وراثت روزانه» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	110159f3-2b4f-485c-961d-bb62d8d3626d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:53.298934	e85aaead-6747-4b21-9e20-ca3471e0bc63
48262b85-190d-4a38-96ef-67ed3e4f5166	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin created section "تست وراثت روزانه" in project "bbc"	su-admin بخش «تست وراثت روزانه» را در پروژه «bbc» ایجاد کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	110159f3-2b4f-485c-961d-bb62d8d3626d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:53.299189	e85aaead-6747-4b21-9e20-ca3471e0bc63
5ba6253f-5c19-4634-94ce-102709bbf447	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	Your project-wide access to "bbc" was removed	دسترسی شما در سطح پروژه «bbc» حذف شد	/projects	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:54.557691	e85aaead-6747-4b21-9e20-ca3471e0bc63
7473f054-5e3c-4710-9d0e-a389c46886b9	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin removed baba's project-wide access to "bbc"	su-admin دسترسی سطح پروژه baba را از «bbc» حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:54.583667	e85aaead-6747-4b21-9e20-ca3471e0bc63
4cc1dfc5-a16f-4de9-bc99-0f045be87e87	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin deleted section "تست وراثت روزانه"	su-admin بخش «تست وراثت روزانه» را حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	110159f3-2b4f-485c-961d-bb62d8d3626d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:54.923373	e85aaead-6747-4b21-9e20-ca3471e0bc63
8dd57210-6c1a-4074-9a6d-2afdf6758739	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin removed baba's project-wide access to "bbc"	su-admin دسترسی سطح پروژه baba را از «bbc» حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/details	project	e85aaead-6747-4b21-9e20-ca3471e0bc63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:54.592688	e85aaead-6747-4b21-9e20-ca3471e0bc63
ff152ace-2a68-4bb5-ab6e-3e35c76a3290	4a746887-f6ff-4433-af2a-b040650769ff	other	su-admin deleted section "تست وراثت روزانه"	su-admin بخش «تست وراثت روزانه» را حذف کرد	/projects/e85aaead-6747-4b21-9e20-ca3471e0bc63/sections	section	110159f3-2b4f-485c-961d-bb62d8d3626d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:55:54.912714	e85aaead-6747-4b21-9e20-ca3471e0bc63
a57af9e7-70f0-4186-b8e9-300bfe3de5e5	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created project "bbc2"	su-admin پروژه «bbc2» را ایجاد کرد	/projects/aba04de4-640f-41f9-acd3-ac4417082c6c/details	project	aba04de4-640f-41f9-acd3-ac4417082c6c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:59:11.707994	aba04de4-640f-41f9-acd3-ac4417082c6c
2ef5e245-5cda-4586-bfb1-6d378e098fd9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created section "student" in project "bbc2"	su-admin بخش «student» را در پروژه «bbc2» ایجاد کرد	/projects/aba04de4-640f-41f9-acd3-ac4417082c6c/sections	section	ba830280-7f7d-4b34-8beb-c2b886136cde	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 11:59:59.437513	aba04de4-640f-41f9-acd3-ac4417082c6c
3ee9c8c8-d474-4eeb-89aa-c30f31d6cf54	2fdbf5ac-23db-496d-a314-855f4cdccceb	assignment	You were given read_only access to ALL sections of project "bbc2" (current and future)	دسترسی فقط خواندن به تمام بخش‌های پروژه «bbc2» (فعلی و آینده) به شما داده شد	/projects/aba04de4-640f-41f9-acd3-ac4417082c6c/sections	project	aba04de4-640f-41f9-acd3-ac4417082c6c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 12:00:42.96558	aba04de4-640f-41f9-acd3-ac4417082c6c
134b0612-bb16-4849-9ee2-3945fcb2c535	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	baba was given project-wide read_only access to "bbc2"	baba دسترسی فقط خواندن در سطح پروژه «bbc2» گرفت	/projects/aba04de4-640f-41f9-acd3-ac4417082c6c/details	project	aba04de4-640f-41f9-acd3-ac4417082c6c	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 12:00:42.991154	aba04de4-640f-41f9-acd3-ac4417082c6c
fc916c17-0d2d-46af-8db4-902107a794ec	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin created task "hghgh" in section "student"	su-admin تسک «hghgh» را در بخش «student» ایجاد کرد	/sections/ba830280-7f7d-4b34-8beb-c2b886136cde/tasks	task	988c185c-6020-40bb-8087-d3c63d35eddb	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 12:01:46.646735	aba04de4-640f-41f9-acd3-ac4417082c6c
89dd2e26-ec57-4598-98d0-32e220539246	ef4c534e-c2b2-4ff2-8794-76861bf7749d	other	su-admin updated task "hghgh"	su-admin تسک «hghgh» را ویرایش کرد	/sections/ba830280-7f7d-4b34-8beb-c2b886136cde/tasks	task	988c185c-6020-40bb-8087-d3c63d35eddb	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 12:02:09.178561	aba04de4-640f-41f9-acd3-ac4417082c6c
547c2f7c-2018-4b29-9710-6eb2fbba04ef	2fdbf5ac-23db-496d-a314-855f4cdccceb	other	su-admin updated task "hghgh"	su-admin تسک «hghgh» را ویرایش کرد	/sections/ba830280-7f7d-4b34-8beb-c2b886136cde/tasks	task	988c185c-6020-40bb-8087-d3c63d35eddb	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f	2026-07-11 12:02:09.179265	aba04de4-640f-41f9-acd3-ac4417082c6c
\.


--
-- Data for Name: project_chat_audit_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_chat_audit_log (id, chat_id, action, actor_id, target_user_id, "timestamp", details) FROM stdin;
2b10c11e-ff06-44bb-be7c-b7f40ef6da88	8154ffba-cf32-4309-a64d-3d224527bd87	auto_add_member	2fdbf5ac-23db-496d-a314-855f4cdccceb	2fdbf5ac-23db-496d-a314-855f4cdccceb	2026-07-11 07:55:05.258507	{"reason": "section_access_granted", "section_id": "a1c2e0c0-bd55-431c-af54-174680cc92ca"}
81834a1f-f07e-49b1-91ad-9715fa0fe3d9	8154ffba-cf32-4309-a64d-3d224527bd87	auto_remove_member	2fdbf5ac-23db-496d-a314-855f4cdccceb	2fdbf5ac-23db-496d-a314-855f4cdccceb	2026-07-11 11:36:56.922089	{"reason": "no_section_access"}
d96ac67d-98c0-47b6-9710-ffafe434587d	8154ffba-cf32-4309-a64d-3d224527bd87	auto_remove_member	2fdbf5ac-23db-496d-a314-855f4cdccceb	2fdbf5ac-23db-496d-a314-855f4cdccceb	2026-07-11 11:55:54.533453	{"reason": "no_section_access"}
78fc1c03-fc3d-4e9c-88ab-2a701584fcd8	7790fc16-2c6e-44ac-9c41-6ef0fd70eec2	auto_add_member	2fdbf5ac-23db-496d-a314-855f4cdccceb	2fdbf5ac-23db-496d-a314-855f4cdccceb	2026-07-11 12:00:42.948569	{"reason": "project_access_granted", "project_id": "aba04de4-640f-41f9-acd3-ac4417082c6c"}
\.


--
-- Data for Name: project_chat_members; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_chat_members (id, chat_id, user_id, added_by, added_at, removed_at, is_active) FROM stdin;
11a52480-9e56-48cb-a2bf-66430318317f	8154ffba-cf32-4309-a64d-3d224527bd87	2fdbf5ac-23db-496d-a314-855f4cdccceb	2fdbf5ac-23db-496d-a314-855f4cdccceb	2026-07-11 07:55:05.251553	2026-07-11 11:55:54.5257	f
76ca5050-066e-4d1b-8906-8e263528d32b	7790fc16-2c6e-44ac-9c41-6ef0fd70eec2	2fdbf5ac-23db-496d-a314-855f4cdccceb	2fdbf5ac-23db-496d-a314-855f4cdccceb	2026-07-11 12:00:42.935438	\N	t
\.


--
-- Data for Name: project_chat_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_chat_messages (id, chat_id, user_id, content, type, file_url, original_filename, file_size, mimetype, reply_to, created_at, edited_at, deleted_at) FROM stdin;
3ee371b8-7dc8-4c33-804e-4d26c41ceb6a	8154ffba-cf32-4309-a64d-3d224527bd87	ef4c534e-c2b2-4ff2-8794-76861bf7749d	پپ	text	\N	\N	\N	\N	\N	2026-07-11 08:39:58.351	\N	\N
\.


--
-- Data for Name: project_chat_pins; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_chat_pins (id, chat_id, message_id, pinned_by, pinned_at) FROM stdin;
\.


--
-- Data for Name: project_chats; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_chats (id, project_id, created_at) FROM stdin;
8154ffba-cf32-4309-a64d-3d224527bd87	e85aaead-6747-4b21-9e20-ca3471e0bc63	2026-07-11 08:39:49.25
410d6712-953f-44ca-b4ea-43362c45b1a6	e85aaead-6747-4b21-9e20-ca3471e0bc63	2026-07-11 08:39:49.289
7790fc16-2c6e-44ac-9c41-6ef0fd70eec2	aba04de4-640f-41f9-acd3-ac4417082c6c	2026-07-11 12:00:42.919678
\.


--
-- Data for Name: project_member_access; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_member_access (id, project_id, user_id, access_level, created_by, created_at, updated_at) FROM stdin;
48cf0d06-dfec-467e-8f5a-c1eddb8ba507	aba04de4-640f-41f9-acd3-ac4417082c6c	2fdbf5ac-23db-496d-a314-855f4cdccceb	read_only	ef4c534e-c2b2-4ff2-8794-76861bf7749d	2026-07-11 12:00:42.873595	2026-07-11 12:00:42.873595
\.


--
-- Data for Name: project_memberships; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_memberships (id, project_id, user_id, role, created_by, created_at, updated_at) FROM stdin;
1c4d321e-a9da-4915-a1c7-fb20ca245835	e85aaead-6747-4b21-9e20-ca3471e0bc63	4a746887-f6ff-4433-af2a-b040650769ff	project_admin	\N	2026-07-11 07:52:42.826	2026-07-11 07:52:42.826
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.projects (id, name, description, created_by, status, archived, created_at, updated_at) FROM stdin;
e85aaead-6747-4b21-9e20-ca3471e0bc63	bbc		ef4c534e-c2b2-4ff2-8794-76861bf7749d	active	t	2026-07-11 07:07:57.88	2026-07-11 11:51:26.685
aba04de4-640f-41f9-acd3-ac4417082c6c	bbc2		ef4c534e-c2b2-4ff2-8794-76861bf7749d	active	f	2026-07-11 15:59:11.665	2026-07-11 15:59:11.665
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.refresh_tokens (id, user_id, token, expires_at, created_at) FROM stdin;
1	ef4c534e-c2b2-4ff2-8794-76861bf7749d	a940958a-0e4d-4339-9347-0db34225687c	2026-07-12 14:16:26.857	2026-07-05 14:16:26.858338
2	ef4c534e-c2b2-4ff2-8794-76861bf7749d	0df0af4a-2d24-4c0b-a6e2-b225a983c338	2026-07-12 14:18:44.317	2026-07-05 14:18:44.318116
3	ef4c534e-c2b2-4ff2-8794-76861bf7749d	468daf16-a96b-4aba-8f9a-6272bddee9f1	2026-07-12 14:19:25.301	2026-07-05 14:19:25.302655
4	ef4c534e-c2b2-4ff2-8794-76861bf7749d	5dab084f-94ad-4dfb-9571-386a9d7a9d04	2026-07-12 15:13:35.863	2026-07-05 15:13:35.863596
6	ef4c534e-c2b2-4ff2-8794-76861bf7749d	1c69967a-d288-4109-81de-0e81a3ee914a	2026-07-13 01:22:39.871	2026-07-06 01:22:39.874619
7	ef4c534e-c2b2-4ff2-8794-76861bf7749d	b3e747d3-d7ae-43fa-9636-d1d0d3f61dc9	2026-07-13 02:02:42.787	2026-07-06 02:02:42.787948
8	ef4c534e-c2b2-4ff2-8794-76861bf7749d	3a6fbb17-1321-4fde-b2b4-7db08ae763f6	2026-07-13 02:03:13.036	2026-07-06 02:03:13.037287
9	ef4c534e-c2b2-4ff2-8794-76861bf7749d	81b29967-0caa-4086-9fa8-5cbdc9542b03	2026-07-13 02:55:08.561	2026-07-06 02:55:08.563704
10	ef4c534e-c2b2-4ff2-8794-76861bf7749d	1104f026-f952-467a-992e-b3a430c653bf	2026-07-13 08:10:47.596	2026-07-06 08:10:47.59706
11	ef4c534e-c2b2-4ff2-8794-76861bf7749d	740e2c7c-4cc2-4865-aefd-41c4e5d55315	2026-07-13 08:37:05.96	2026-07-06 08:37:05.961107
12	ef4c534e-c2b2-4ff2-8794-76861bf7749d	85b1432b-a570-490c-bb8c-3ad8d99f18c9	2026-07-13 08:41:09.507	2026-07-06 08:41:09.508444
13	ef4c534e-c2b2-4ff2-8794-76861bf7749d	647a3a01-318b-4537-9de1-01f057e02b68	2026-07-13 11:18:16.606	2026-07-06 11:18:16.609793
14	ef4c534e-c2b2-4ff2-8794-76861bf7749d	9ee52c1e-9cd9-402b-af99-bcdecdcbe5c2	2026-07-13 11:25:29.652	2026-07-06 11:25:29.65271
15	ef4c534e-c2b2-4ff2-8794-76861bf7749d	7a76da1f-3733-4239-a139-c9f9a88e1ac1	2026-07-13 11:31:19.052	2026-07-06 11:31:19.053717
16	ef4c534e-c2b2-4ff2-8794-76861bf7749d	573a39f8-9a3e-4e3f-9683-9a1f7540da51	2026-07-15 03:44:23.011	2026-07-08 03:44:23.013052
17	ef4c534e-c2b2-4ff2-8794-76861bf7749d	5fe2c16f-b93e-47ab-9eca-4c01d0ce9001	2026-07-15 05:02:39.918	2026-07-08 05:02:39.920826
18	ef4c534e-c2b2-4ff2-8794-76861bf7749d	334e6d81-02d2-4f14-a25b-a7d3bf72813c	2026-07-15 07:18:59.727	2026-07-08 07:18:59.728754
19	ef4c534e-c2b2-4ff2-8794-76861bf7749d	a5dfb31f-3006-4a3c-bd1d-c363c01038e2	2026-07-15 07:31:18.52	2026-07-08 07:31:18.521595
20	ef4c534e-c2b2-4ff2-8794-76861bf7749d	7a36cd38-f249-461c-93a9-e7df9c9d01ae	2026-07-15 07:32:46.014	2026-07-08 07:32:46.01706
22	ef4c534e-c2b2-4ff2-8794-76861bf7749d	10718298-14df-4e3e-a5bd-4af145e58f94	2026-07-15 07:37:15.395	2026-07-08 07:37:15.397464
23	ef4c534e-c2b2-4ff2-8794-76861bf7749d	dc386c9f-97f1-42d9-ab56-d01ccff81a08	2026-07-15 07:37:47.091	2026-07-08 07:37:47.09221
26	ef4c534e-c2b2-4ff2-8794-76861bf7749d	937dc95f-ad59-4a0d-8ad3-3bb5a105d78e	2026-07-15 07:43:04.344	2026-07-08 07:43:04.34542
27	ef4c534e-c2b2-4ff2-8794-76861bf7749d	b9a8dd8f-c841-4dfd-b3ce-7c86ab9ecd77	2026-07-15 07:43:09.155	2026-07-08 07:43:09.156222
28	ef4c534e-c2b2-4ff2-8794-76861bf7749d	ca0b7cb0-035e-461a-901a-e84e9ca6c643	2026-07-15 07:43:13.038	2026-07-08 07:43:13.038971
29	ef4c534e-c2b2-4ff2-8794-76861bf7749d	da3eea4e-2f07-4825-9af2-d27383d883a6	2026-07-15 07:43:15.087	2026-07-08 07:43:15.088084
30	ef4c534e-c2b2-4ff2-8794-76861bf7749d	a5603725-e63a-413f-8a05-a11489dcd21a	2026-07-15 07:43:15.596	2026-07-08 07:43:15.596675
32	ef4c534e-c2b2-4ff2-8794-76861bf7749d	5a191144-79d5-4614-bd66-fe9325c52008	2026-07-15 09:53:55.968	2026-07-08 09:53:55.969596
33	ef4c534e-c2b2-4ff2-8794-76861bf7749d	af7c2346-0e3a-492d-906c-cd0517d89c3d	2026-07-15 09:55:22.573	2026-07-08 09:55:22.575211
34	ef4c534e-c2b2-4ff2-8794-76861bf7749d	56201ea7-0c1e-484e-aa71-d68e184f548b	2026-07-15 09:55:49.569	2026-07-08 09:55:49.570778
35	ef4c534e-c2b2-4ff2-8794-76861bf7749d	86dbe819-a491-4191-8dcf-e54b599dab49	2026-07-15 09:56:26.707	2026-07-08 09:56:26.716479
36	ef4c534e-c2b2-4ff2-8794-76861bf7749d	5903c05e-5d47-4586-8720-0b465998f77e	2026-07-15 12:20:38.529	2026-07-08 12:20:38.530434
37	ef4c534e-c2b2-4ff2-8794-76861bf7749d	c3f45088-64dd-4397-b928-8d49dd4db344	2026-07-15 12:55:31.673	2026-07-08 12:55:31.673855
38	ef4c534e-c2b2-4ff2-8794-76861bf7749d	c93a439f-307e-430a-bb3f-e6947ed34619	2026-07-15 12:56:10.566	2026-07-08 12:56:10.567385
39	ef4c534e-c2b2-4ff2-8794-76861bf7749d	8466c556-bf60-40c6-927f-95e5985170a8	2026-07-15 13:40:46.795	2026-07-08 13:40:46.798442
40	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f4aaad90-529e-4257-8daf-21e6c7dc64c6	2026-07-15 13:42:26.457	2026-07-08 13:42:26.457713
43	ef4c534e-c2b2-4ff2-8794-76861bf7749d	51bb144f-5e27-4fa7-97bd-8b29497dafad	2026-07-15 13:50:14.456	2026-07-08 13:50:14.456954
44	ef4c534e-c2b2-4ff2-8794-76861bf7749d	c33774a2-b3ae-45ba-8cce-b1e4071549a9	2026-07-15 14:15:10.77	2026-07-08 14:15:10.771063
45	ef4c534e-c2b2-4ff2-8794-76861bf7749d	bc7f328d-5556-441a-8b17-b6339793dfa3	2026-07-15 14:15:43.355	2026-07-08 14:15:43.356346
46	ef4c534e-c2b2-4ff2-8794-76861bf7749d	edbf95a0-f9a5-46c4-b827-d7ad85f9a0e5	2026-07-15 14:17:40.048	2026-07-08 14:17:40.048967
47	ef4c534e-c2b2-4ff2-8794-76861bf7749d	aa2d2561-4fc9-4ba8-8789-b5a98b38fde1	2026-07-15 14:18:21.995	2026-07-08 14:18:21.996373
48	ef4c534e-c2b2-4ff2-8794-76861bf7749d	a22f5d12-73c2-4f78-b981-e4e63fb15dbf	2026-07-15 14:19:24.151	2026-07-08 14:19:24.15218
49	ef4c534e-c2b2-4ff2-8794-76861bf7749d	b3617790-7fa5-4c77-9d2f-35ad5c314ea9	2026-07-15 14:24:12.523	2026-07-08 14:24:12.525374
50	ef4c534e-c2b2-4ff2-8794-76861bf7749d	0cc0cd10-124f-4c80-a41a-045ec5af0bec	2026-07-15 14:26:25.326	2026-07-08 14:26:25.327404
51	ef4c534e-c2b2-4ff2-8794-76861bf7749d	197c3829-f35e-4a07-8cc9-19a5cda4dd45	2026-07-15 14:48:54.373	2026-07-08 14:48:54.374
52	ef4c534e-c2b2-4ff2-8794-76861bf7749d	42e52c9d-d339-4eca-9529-717220929709	2026-07-15 14:54:53.623	2026-07-08 14:54:53.624665
53	ef4c534e-c2b2-4ff2-8794-76861bf7749d	4d5d5ec4-24a4-4239-9126-e052b966de7d	2026-07-15 15:02:42.845	2026-07-08 15:02:42.845651
54	ef4c534e-c2b2-4ff2-8794-76861bf7749d	ec2c3292-b3ec-45f5-b646-824d9bc24923	2026-07-15 15:12:26.047	2026-07-08 15:12:26.05284
55	ef4c534e-c2b2-4ff2-8794-76861bf7749d	4cd24e58-2911-483a-8a1f-68776e28f775	2026-07-15 16:04:20.667	2026-07-08 16:04:20.668574
56	ef4c534e-c2b2-4ff2-8794-76861bf7749d	532dc278-3639-4edf-bed8-1176b21a67fc	2026-07-15 17:42:44.382	2026-07-08 17:42:44.384193
57	4a746887-f6ff-4433-af2a-b040650769ff	e4b3c052-5a70-4cc6-8e72-a5062d7a22ed	2026-07-16 04:26:43.449	2026-07-09 04:26:43.451651
58	ef4c534e-c2b2-4ff2-8794-76861bf7749d	d2ddaa09-545e-4fdd-bbc0-e06c93eb4db4	2026-07-16 04:27:06.06	2026-07-09 04:27:06.060937
59	ef4c534e-c2b2-4ff2-8794-76861bf7749d	ce0fef6e-051b-444f-94e1-65635304d840	2026-07-16 04:35:06.472	2026-07-09 04:35:06.472839
60	4a746887-f6ff-4433-af2a-b040650769ff	a15fc943-f686-4fee-97d5-889ea040e0a6	2026-07-17 03:52:04.134	2026-07-10 03:52:04.135817
61	ef4c534e-c2b2-4ff2-8794-76861bf7749d	094854d2-f45c-4ef0-a523-d75c362a14b3	2026-07-17 03:52:08.369	2026-07-10 03:52:08.370164
63	ef4c534e-c2b2-4ff2-8794-76861bf7749d	e012360a-9c4f-41b6-b2f4-0f5d5aa71f65	2026-07-17 05:02:10.717	2026-07-10 05:02:10.718029
64	ef4c534e-c2b2-4ff2-8794-76861bf7749d	9161c5be-cb82-45b1-8d71-5f4321e6190a	2026-07-17 09:13:37.493	2026-07-10 09:13:37.49563
65	ef4c534e-c2b2-4ff2-8794-76861bf7749d	912fb752-448e-4271-9c70-ef48975376eb	2026-07-17 12:34:05.172	2026-07-10 12:34:05.174747
66	4a746887-f6ff-4433-af2a-b040650769ff	6cec4fce-0bea-49df-b890-691132973f56	2026-07-17 12:36:12.931	2026-07-10 12:36:12.932274
67	4a746887-f6ff-4433-af2a-b040650769ff	ba72bc10-d859-4023-82b2-2e4c9c537ef7	2026-07-17 13:00:14.286	2026-07-10 13:00:14.288002
70	4a746887-f6ff-4433-af2a-b040650769ff	3e7469de-14ba-41b2-9bc5-6466fbc070a3	2026-07-17 13:21:19.529	2026-07-10 13:21:19.530496
71	2fdbf5ac-23db-496d-a314-855f4cdccceb	edc58c26-cf5f-45e8-8192-a8bcea87409e	2026-07-17 13:23:55.488	2026-07-10 13:23:55.489894
72	ef4c534e-c2b2-4ff2-8794-76861bf7749d	87379df9-a5d3-4f0c-b24a-81082f895729	2026-07-17 15:39:14.777	2026-07-10 15:39:14.778711
73	2fdbf5ac-23db-496d-a314-855f4cdccceb	25407036-a412-4e76-8bd7-fe42afbe79a8	2026-07-17 15:47:42.1	2026-07-10 15:47:42.101025
74	ef4c534e-c2b2-4ff2-8794-76861bf7749d	266a59e5-ba98-4f82-9ac9-3dfcfc842455	2026-07-17 16:19:33.576	2026-07-10 16:19:33.57689
75	ef4c534e-c2b2-4ff2-8794-76861bf7749d	7b2272c8-7839-4dfb-895c-7fcf68788821	2026-07-18 02:53:43.767	2026-07-11 02:53:43.769334
76	4a746887-f6ff-4433-af2a-b040650769ff	eed91561-d195-4ded-bae6-88bcdf7f3be9	2026-07-18 02:53:48.365	2026-07-11 02:53:48.366547
77	ef4c534e-c2b2-4ff2-8794-76861bf7749d	f3eddd19-cf41-4106-8197-0c2673dd3759	2026-07-18 03:37:23.009	2026-07-11 03:37:23.012683
79	ef4c534e-c2b2-4ff2-8794-76861bf7749d	e2cc66bc-1f23-499a-8a2f-1df23487d1d6	2026-07-18 04:49:35.972	2026-07-11 04:49:35.974729
80	ef4c534e-c2b2-4ff2-8794-76861bf7749d	d4ddeaec-d1bf-4f18-9c79-84092f4788d3	2026-07-18 04:50:39.044	2026-07-11 04:50:39.04751
81	ef4c534e-c2b2-4ff2-8794-76861bf7749d	bd2132c6-aa71-479a-ab98-bb11ad437603	2026-07-18 05:00:34.339	2026-07-11 05:00:34.340372
82	ef4c534e-c2b2-4ff2-8794-76861bf7749d	5476917a-d4b3-4316-843a-033d3e6004b8	2026-07-18 05:04:14.2	2026-07-11 05:04:14.201314
\.


--
-- Data for Name: section_memberships; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.section_memberships (id, section_id, user_id, access_level, created_by, created_at, updated_at) FROM stdin;
51cbeccf-141b-4360-a077-5957ca35eb49	ba830280-7f7d-4b34-8beb-c2b886136cde	2fdbf5ac-23db-496d-a314-855f4cdccceb	read_only	\N	2026-07-11 12:00:42.887952	2026-07-11 12:00:42.887952
\.


--
-- Data for Name: sections; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sections (id, name, description, project_id, created_by, "order", status, archived, created_at, updated_at) FROM stdin;
a1c2e0c0-bd55-431c-af54-174680cc92ca	sectionnnnnnnnn		e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	1	active	f	2026-07-11 07:08:22.41	2026-07-11 07:08:22.41
6c8eea76-15d6-4cc3-94d3-c45c16e52642	section		e85aaead-6747-4b21-9e20-ca3471e0bc63	\N	2	active	f	2026-07-11 11:53:45.864	2026-07-11 11:53:45.864
ba830280-7f7d-4b34-8beb-c2b886136cde	student		aba04de4-640f-41f9-acd3-ac4417082c6c	\N	1	active	f	2026-07-11 15:59:59.39	2026-07-11 15:59:59.39
\.


--
-- Data for Name: task_activities; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.task_activities (id, task_id, user_id, action, details, created_at) FROM stdin;
cbbc964f-b139-4aa6-9e1e-126c5388b1c9	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	created	"Task \\"wwwswsw\\" was created"	2026-07-11 07:08:59.772
3dc92cbb-78ae-4e75-b7b7-d5c399f5f47c	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	comment_add	{"comment": {"id": "0b0f5326-e999-4260-a373-2d5c97c2c4c9", "content": "sasasdsad", "task_id": "df6df064-bb16-4f42-a428-2da1b186de68", "user_id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "created_at": "2026-07-11T11:09:29.022Z"}}	2026-07-11 07:09:29.039
ec38ba9b-24d4-44a9-abb0-2c16eca79adf	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	comment_add	{"comment": {"id": "ba50a2a1-70bf-419e-9079-6d681e48b866", "content": "asdasdsa", "task_id": "df6df064-bb16-4f42-a428-2da1b186de68", "user_id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "created_at": "2026-07-11T11:09:31.717Z"}}	2026-07-11 07:09:31.729
d2e30245-b3ed-4080-bb85-0e1073d9d7bb	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	attachment_add	{"attachment": {"id": "f07c03cc-0b7e-4284-b476-f28b4fbedd29", "url": "/projects/bbc/tasks/sectionnnnnnnnn/wwwswsw/su-admin_1783753777962_vuhmc7_openvpn.txt", "user": {"id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "email": "admin@example.com", "username": "su-admin"}, "task_id": "df6df064-bb16-4f42-a428-2da1b186de68", "user_id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "filename": "02f3503a36e047b567e9ccea9009c138", "file_path": "uploads/02f3503a36e047b567e9ccea9009c138", "file_size": 97, "mime_type": "text/plain", "created_at": "2026-07-11T11:09:37.979Z", "original_name": "openvpn.txt"}}	2026-07-11 07:09:38.006
af4d484a-3183-499b-9373-339890ac0016	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	created	"Task \\"شسیشسیسی\\" was created"	2026-07-11 07:27:59.156
de09c351-5229-434a-a9a9-363c616c90b9	ed9c2cd2-da90-4e01-92ec-f350c0df1413	ef4c534e-c2b2-4ff2-8794-76861bf7749d	created	"Task \\"كطٓكٓ\\" was created"	2026-07-11 07:33:32.3
fb491cea-c7e7-4c9e-949f-dc6c00a0a879	fe50cc15-190f-4463-a728-9e516fde5419	ef4c534e-c2b2-4ff2-8794-76861bf7749d	created	"Task \\"حل مشکلات شمسی فروشگاه\\" was created"	2026-07-11 11:58:45.711
5c9c2ec3-0926-4bb6-836e-931a4abba461	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	status_change	{"newTask": {"id": "ae624fb6-537b-48a7-9c3e-920adc71ba7d", "title": "شسیشسیسی", "status": "in_progress", "creator": {"id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "email": "admin@example.com", "username": "su-admin"}, "section": {"id": "a1c2e0c0-bd55-431c-af54-174680cc92ca", "name": "sectionnnnnnnnn"}, "assignee": null, "due_date": "2026-07-11T11:27:49.715Z", "priority": "medium", "created_at": "2026-07-11T11:27:59.061Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "a1c2e0c0-bd55-431c-af54-174680cc92ca", "updated_at": "2026-07-11T15:59:49.758Z", "assigned_to": null, "description": null}, "oldTask": {"id": "ae624fb6-537b-48a7-9c3e-920adc71ba7d", "title": "شسیشسیسی", "status": "in_progress", "due_date": "2026-07-11T11:27:49.715Z", "priority": "medium", "created_at": "2026-07-11T11:27:59.061Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "a1c2e0c0-bd55-431c-af54-174680cc92ca", "updated_at": "2026-07-11T11:59:49.758Z", "assigned_to": null, "description": null}}	2026-07-11 11:59:49.813
a9cd17d4-9617-4f87-abbb-1b340dbe7542	ae624fb6-537b-48a7-9c3e-920adc71ba7d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	status_change	{"newTask": {"id": "ae624fb6-537b-48a7-9c3e-920adc71ba7d", "title": "شسیشسیسی", "status": "done", "creator": {"id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "email": "admin@example.com", "username": "su-admin"}, "section": {"id": "a1c2e0c0-bd55-431c-af54-174680cc92ca", "name": "sectionnnnnnnnn"}, "assignee": null, "due_date": "2026-07-11T11:27:49.715Z", "priority": "medium", "created_at": "2026-07-11T11:27:59.061Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "a1c2e0c0-bd55-431c-af54-174680cc92ca", "updated_at": "2026-07-11T16:00:02.530Z", "assigned_to": null, "description": null}, "oldTask": {"id": "ae624fb6-537b-48a7-9c3e-920adc71ba7d", "title": "شسیشسیسی", "status": "done", "due_date": "2026-07-11T11:27:49.715Z", "priority": "medium", "created_at": "2026-07-11T11:27:59.061Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "a1c2e0c0-bd55-431c-af54-174680cc92ca", "updated_at": "2026-07-11T12:00:02.530Z", "assigned_to": null, "description": null}}	2026-07-11 12:00:02.554
3bc25d87-ca3e-4346-b982-e2b38d05c0d1	fe50cc15-190f-4463-a728-9e516fde5419	ef4c534e-c2b2-4ff2-8794-76861bf7749d	status_change	{"newTask": {"id": "fe50cc15-190f-4463-a728-9e516fde5419", "title": "حل مشکلات شمسی فروشگاه", "status": "done", "creator": {"id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "email": "admin@example.com", "username": "su-admin"}, "section": {"id": "6c8eea76-15d6-4cc3-94d3-c45c16e52642", "name": "section"}, "assignee": {"id": "4a746887-f6ff-4433-af2a-b040650769ff", "email": "mosa23mohammadi9@gmail.com", "username": "ali"}, "due_date": "2026-07-13T23:30:00.000Z", "priority": "medium", "created_at": "2026-07-11T15:58:45.678Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "6c8eea76-15d6-4cc3-94d3-c45c16e52642", "updated_at": "2026-07-11T16:00:09.413Z", "assigned_to": "4a746887-f6ff-4433-af2a-b040650769ff", "description": "قرار گفته گارد باطری چارج نگهداری نمیکند"}, "oldTask": {"id": "fe50cc15-190f-4463-a728-9e516fde5419", "title": "حل مشکلات شمسی فروشگاه", "status": "done", "due_date": "2026-07-13T23:30:00.000Z", "priority": "medium", "created_at": "2026-07-11T15:58:45.678Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "6c8eea76-15d6-4cc3-94d3-c45c16e52642", "updated_at": "2026-07-11T12:00:09.413Z", "assigned_to": "4a746887-f6ff-4433-af2a-b040650769ff", "description": "قرار گفته گارد باطری چارج نگهداری نمیکند"}}	2026-07-11 12:00:09.43
ee01cde8-c1e5-46a3-974a-4d7f2bf5329d	988c185c-6020-40bb-8087-d3c63d35eddb	ef4c534e-c2b2-4ff2-8794-76861bf7749d	created	"Task \\"hghgh\\" was created"	2026-07-11 16:01:46.622
5f1cb08d-705b-423c-a0d6-ef37cb44eb67	988c185c-6020-40bb-8087-d3c63d35eddb	ef4c534e-c2b2-4ff2-8794-76861bf7749d	edit	{"newTask": {"id": "988c185c-6020-40bb-8087-d3c63d35eddb", "title": "hghgh", "status": "todo", "creator": {"id": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "email": "admin@example.com", "username": "su-admin"}, "section": {"id": "ba830280-7f7d-4b34-8beb-c2b886136cde", "name": "student"}, "assignee": {"id": "2fdbf5ac-23db-496d-a314-855f4cdccceb", "email": "anwari2299fahim2@gmail.com", "username": "baba"}, "due_date": "2026-07-17T08:30:00.000Z", "priority": "medium", "created_at": "2026-07-11T20:01:46.586Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "ba830280-7f7d-4b34-8beb-c2b886136cde", "updated_at": "2026-07-11T20:02:09.117Z", "assigned_to": "2fdbf5ac-23db-496d-a314-855f4cdccceb", "description": null}, "oldTask": {"id": "988c185c-6020-40bb-8087-d3c63d35eddb", "title": "hghgh", "status": "todo", "due_date": "2026-07-17T08:30:00.000Z", "priority": "medium", "created_at": "2026-07-11T20:01:46.586Z", "created_by": "ef4c534e-c2b2-4ff2-8794-76861bf7749d", "section_id": "ba830280-7f7d-4b34-8beb-c2b886136cde", "updated_at": "2026-07-11T16:02:09.117Z", "assigned_to": "2fdbf5ac-23db-496d-a314-855f4cdccceb", "description": null}}	2026-07-11 16:02:09.157
\.


--
-- Data for Name: task_attachments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.task_attachments (id, task_id, user_id, filename, original_name, file_path, file_size, mime_type, url, created_at) FROM stdin;
f07c03cc-0b7e-4284-b476-f28b4fbedd29	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	02f3503a36e047b567e9ccea9009c138	openvpn.txt	uploads/02f3503a36e047b567e9ccea9009c138	97	text/plain	/projects/bbc/tasks/sectionnnnnnnnn/wwwswsw/su-admin_1783753777962_vuhmc7_openvpn.txt	2026-07-11 07:09:37.979
\.


--
-- Data for Name: task_comments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.task_comments (id, task_id, user_id, content, created_at, updated_at) FROM stdin;
0b0f5326-e999-4260-a373-2d5c97c2c4c9	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	sasasdsad	2026-07-11 07:09:29.022	2026-07-11 07:09:29.026993
ba50a2a1-70bf-419e-9079-6d681e48b866	df6df064-bb16-4f42-a428-2da1b186de68	ef4c534e-c2b2-4ff2-8794-76861bf7749d	asdasdsa	2026-07-11 07:09:31.717	2026-07-11 07:09:31.722701
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tasks (id, title, description, section_id, assigned_to, created_by, status, priority, due_date, archived, created_at, updated_at, "position") FROM stdin;
df6df064-bb16-4f42-a428-2da1b186de68	wwwswsw	\N	a1c2e0c0-bd55-431c-af54-174680cc92ca	ef4c534e-c2b2-4ff2-8794-76861bf7749d	ef4c534e-c2b2-4ff2-8794-76861bf7749d	todo	medium	2026-07-24 04:25:00	f	2026-07-11 07:08:59.715	2026-07-11 07:08:59.715	0
ed9c2cd2-da90-4e01-92ec-f350c0df1413	كطٓكٓ	\N	a1c2e0c0-bd55-431c-af54-174680cc92ca	\N	ef4c534e-c2b2-4ff2-8794-76861bf7749d	todo	medium	2026-07-12 11:35:00	f	2026-07-11 07:33:32.134	2026-07-11 07:33:32.134	0
ae624fb6-537b-48a7-9c3e-920adc71ba7d	شسیشسیسی	\N	a1c2e0c0-bd55-431c-af54-174680cc92ca	\N	ef4c534e-c2b2-4ff2-8794-76861bf7749d	done	medium	2026-07-11 07:27:49.715	f	2026-07-11 07:27:59.061	2026-07-11 12:00:02.53	0
fe50cc15-190f-4463-a728-9e516fde5419	حل مشکلات شمسی فروشگاه	قرار گفته گارد باطری چارج نگهداری نمیکند	6c8eea76-15d6-4cc3-94d3-c45c16e52642	4a746887-f6ff-4433-af2a-b040650769ff	ef4c534e-c2b2-4ff2-8794-76861bf7749d	done	medium	2026-07-13 19:30:00	f	2026-07-11 11:58:45.678	2026-07-11 12:00:09.413	0
988c185c-6020-40bb-8087-d3c63d35eddb	hghgh	\N	ba830280-7f7d-4b34-8beb-c2b886136cde	2fdbf5ac-23db-496d-a314-855f4cdccceb	ef4c534e-c2b2-4ff2-8794-76861bf7749d	todo	medium	2026-07-17 04:30:00	f	2026-07-11 16:01:46.586	2026-07-11 16:02:09.117	0
\.


--
-- Data for Name: user_notification_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_notification_settings (user_id, task_assigned, task_status, task_comment, deadline_soon, deadline_overdue, project_changes, section_changes, email_enabled, updated_at) FROM stdin;
ef4c534e-c2b2-4ff2-8794-76861bf7749d	t	t	t	t	t	t	t	t	2026-07-08 12:55:33.326569
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, username, password, email, first_name, last_name, avatar, bio, phone, department, "position", location, website, social_links, preferences, status, last_login, employee_id, job_description, created_at, updated_at, reset_password_token, reset_password_expires, notification_prefs) FROM stdin;
2fdbf5ac-23db-496d-a314-855f4cdccceb	baba	$2b$10$RGcoVMQ58dM6PDZ0Co6O6uPD/1MWS5ykbSaDRfHV3Xm5FUGepxmJS	anwari2299fahim2@gmail.com	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	active	\N	\N	\N	2026-07-08 17:51:00.351	2026-07-08 17:51:00.351	\N	\N	{}
4a746887-f6ff-4433-af2a-b040650769ff	ali	$2b$10$CONa.MSCqtgbLpb6atxkT.TooO3Rtw0qZ066/YfYI9Ff0sCM9l1lu	mosa23mohammadi9@gmail.com	\N	\N	/uploads/avatars/ali_1783785023137_l7ewc8_picture.png	\N	\N	\N	\N	\N	\N	\N	\N	active	\N	\N	\N	2026-07-08 11:41:25.973	2026-07-11 11:50:23.168689	\N	\N	{}
ef4c534e-c2b2-4ff2-8794-76861bf7749d	su-admin	$2b$10$B5DS62rljX0j1AsMBb9VpOGxpM6yNaXB/rgsjm0eL1o/o.v2m2kiq	admin@example.com	Super	Admin	/uploads/avatars/su-admin_1783785747138_cdfox1_screenshot_from_2026-06-29_06-.png	\N	\N	\N	\N	\N	\N	\N	\N	active	\N	\N	\N	2026-07-05 14:10:54.177874	2026-07-11 12:02:27.144057	\N	\N	{"other": true, "comment": true, "mention": true, "deadline": true, "assignment": true}
\.


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 82, true);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: project_chat_audit_log project_chat_audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_audit_log
    ADD CONSTRAINT project_chat_audit_log_pkey PRIMARY KEY (id);


--
-- Name: project_chat_members project_chat_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_members
    ADD CONSTRAINT project_chat_members_pkey PRIMARY KEY (id);


--
-- Name: project_chat_messages project_chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_messages
    ADD CONSTRAINT project_chat_messages_pkey PRIMARY KEY (id);


--
-- Name: project_chat_pins project_chat_pins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_pins
    ADD CONSTRAINT project_chat_pins_pkey PRIMARY KEY (id);


--
-- Name: project_chats project_chats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chats
    ADD CONSTRAINT project_chats_pkey PRIMARY KEY (id);


--
-- Name: project_member_access project_member_access_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_member_access
    ADD CONSTRAINT project_member_access_pkey PRIMARY KEY (id);


--
-- Name: project_member_access project_member_access_project_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_member_access
    ADD CONSTRAINT project_member_access_project_id_user_id_key UNIQUE (project_id, user_id);


--
-- Name: project_memberships project_memberships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_memberships
    ADD CONSTRAINT project_memberships_pkey PRIMARY KEY (id);


--
-- Name: project_memberships project_memberships_project_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_memberships
    ADD CONSTRAINT project_memberships_project_id_user_id_key UNIQUE (project_id, user_id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_key UNIQUE (token);


--
-- Name: section_memberships section_memberships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.section_memberships
    ADD CONSTRAINT section_memberships_pkey PRIMARY KEY (id);


--
-- Name: section_memberships section_memberships_section_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.section_memberships
    ADD CONSTRAINT section_memberships_section_id_user_id_key UNIQUE (section_id, user_id);


--
-- Name: sections sections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sections
    ADD CONSTRAINT sections_pkey PRIMARY KEY (id);


--
-- Name: task_activities task_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_activities
    ADD CONSTRAINT task_activities_pkey PRIMARY KEY (id);


--
-- Name: task_attachments task_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_attachments
    ADD CONSTRAINT task_attachments_pkey PRIMARY KEY (id);


--
-- Name: task_comments task_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: user_notification_settings user_notification_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notification_settings
    ADD CONSTRAINT user_notification_settings_pkey PRIMARY KEY (user_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_employee_id_key UNIQUE (employee_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- Name: idx_audit_logs_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_created ON public.audit_logs USING btree (created_at DESC);


--
-- Name: idx_audit_logs_resource; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_resource ON public.audit_logs USING btree (resource_type, resource_id);


--
-- Name: idx_chat_messages_chat_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_messages_chat_created ON public.project_chat_messages USING btree (chat_id, created_at DESC);


--
-- Name: idx_notif_entity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notif_entity ON public.notifications USING btree (entity_type, entity_id);


--
-- Name: idx_notif_unread; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notif_unread ON public.notifications USING btree (user_id, read) WHERE (read = false);


--
-- Name: idx_notif_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notif_user ON public.notifications USING btree (user_id);


--
-- Name: idx_notifications_project; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_project ON public.notifications USING btree (project_id);


--
-- Name: idx_notifications_user_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_created ON public.notifications USING btree (user_id, created_at DESC);


--
-- Name: idx_notifications_user_read; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_read ON public.notifications USING btree (user_id, read);


--
-- Name: idx_project_member_access_project; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_project_member_access_project ON public.project_member_access USING btree (project_id);


--
-- Name: idx_project_member_access_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_project_member_access_user ON public.project_member_access USING btree (user_id);


--
-- Name: idx_project_memberships_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_project_memberships_user ON public.project_memberships USING btree (user_id);


--
-- Name: idx_section_memberships_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_section_memberships_user ON public.section_memberships USING btree (user_id);


--
-- Name: idx_sections_project; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sections_project ON public.sections USING btree (project_id);


--
-- Name: idx_sections_project_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sections_project_order ON public.sections USING btree (project_id, "order");


--
-- Name: idx_task_activities_task; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_task_activities_task ON public.task_activities USING btree (task_id, created_at DESC);


--
-- Name: idx_task_attachments_task; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_task_attachments_task ON public.task_attachments USING btree (task_id);


--
-- Name: idx_task_comments_task; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_task_comments_task ON public.task_comments USING btree (task_id);


--
-- Name: idx_tasks_assigned; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tasks_assigned ON public.tasks USING btree (assigned_to);


--
-- Name: idx_tasks_due_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tasks_due_date ON public.tasks USING btree (due_date) WHERE (due_date IS NOT NULL);


--
-- Name: idx_tasks_section; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tasks_section ON public.tasks USING btree (section_id);


--
-- Name: idx_tasks_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tasks_status ON public.tasks USING btree (status);


--
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notifications notifications_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_chat_audit_log project_chat_audit_log_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_audit_log
    ADD CONSTRAINT project_chat_audit_log_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: project_chat_audit_log project_chat_audit_log_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_audit_log
    ADD CONSTRAINT project_chat_audit_log_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.project_chats(id) ON DELETE CASCADE;


--
-- Name: project_chat_audit_log project_chat_audit_log_target_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_audit_log
    ADD CONSTRAINT project_chat_audit_log_target_user_id_fkey FOREIGN KEY (target_user_id) REFERENCES public.users(id);


--
-- Name: project_chat_members project_chat_members_added_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_members
    ADD CONSTRAINT project_chat_members_added_by_fkey FOREIGN KEY (added_by) REFERENCES public.users(id);


--
-- Name: project_chat_members project_chat_members_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_members
    ADD CONSTRAINT project_chat_members_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.project_chats(id) ON DELETE CASCADE;


--
-- Name: project_chat_members project_chat_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_members
    ADD CONSTRAINT project_chat_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_chat_messages project_chat_messages_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_messages
    ADD CONSTRAINT project_chat_messages_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.project_chats(id) ON DELETE CASCADE;


--
-- Name: project_chat_messages project_chat_messages_reply_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_messages
    ADD CONSTRAINT project_chat_messages_reply_to_fkey FOREIGN KEY (reply_to) REFERENCES public.project_chat_messages(id);


--
-- Name: project_chat_messages project_chat_messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_messages
    ADD CONSTRAINT project_chat_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_chat_pins project_chat_pins_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_pins
    ADD CONSTRAINT project_chat_pins_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.project_chats(id) ON DELETE CASCADE;


--
-- Name: project_chat_pins project_chat_pins_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_pins
    ADD CONSTRAINT project_chat_pins_message_id_fkey FOREIGN KEY (message_id) REFERENCES public.project_chat_messages(id) ON DELETE CASCADE;


--
-- Name: project_chat_pins project_chat_pins_pinned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chat_pins
    ADD CONSTRAINT project_chat_pins_pinned_by_fkey FOREIGN KEY (pinned_by) REFERENCES public.users(id);


--
-- Name: project_chats project_chats_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_chats
    ADD CONSTRAINT project_chats_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_member_access project_member_access_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_member_access
    ADD CONSTRAINT project_member_access_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_member_access project_member_access_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_member_access
    ADD CONSTRAINT project_member_access_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: project_memberships project_memberships_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_memberships
    ADD CONSTRAINT project_memberships_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: project_memberships project_memberships_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_memberships
    ADD CONSTRAINT project_memberships_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_memberships project_memberships_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_memberships
    ADD CONSTRAINT project_memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: projects projects_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: section_memberships section_memberships_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.section_memberships
    ADD CONSTRAINT section_memberships_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: section_memberships section_memberships_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.section_memberships
    ADD CONSTRAINT section_memberships_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.sections(id) ON DELETE CASCADE;


--
-- Name: section_memberships section_memberships_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.section_memberships
    ADD CONSTRAINT section_memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: sections sections_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sections
    ADD CONSTRAINT sections_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: sections sections_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sections
    ADD CONSTRAINT sections_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: task_activities task_activities_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_activities
    ADD CONSTRAINT task_activities_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_activities task_activities_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_activities
    ADD CONSTRAINT task_activities_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: task_attachments task_attachments_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_attachments
    ADD CONSTRAINT task_attachments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_attachments task_attachments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_attachments
    ADD CONSTRAINT task_attachments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: task_comments task_comments_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_comments task_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: tasks tasks_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- Name: tasks tasks_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.sections(id) ON DELETE CASCADE;


--
-- Name: user_notification_settings user_notification_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notification_settings
    ADD CONSTRAINT user_notification_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--
