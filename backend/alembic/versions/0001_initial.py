"""Initial schema: users, patients, calculation_records

Revision ID: 0001_initial
Revises: 
Create Date: 2025-01-01 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'users',
        sa.Column('id',              sa.Integer(),     nullable=False),
        sa.Column('email',           sa.String(255),   nullable=False),
        sa.Column('full_name',       sa.String(255),   nullable=False),
        sa.Column('hashed_password', sa.String(255),   nullable=False),
        sa.Column('role',            sa.String(50),    nullable=True,  server_default='clinician'),
        sa.Column('is_active',       sa.Boolean(),     nullable=True,  server_default='true'),
        sa.Column('department',      sa.String(255),   nullable=True),
        sa.Column('created_at',      sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at',      sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)
    op.create_index('ix_users_id',    'users', ['id'],    unique=False)

    op.create_table(
        'patients',
        sa.Column('id',            sa.Integer(),    nullable=False),
        sa.Column('mrn',           sa.String(100),  nullable=False),
        sa.Column('full_name',     sa.String(255),  nullable=False),
        sa.Column('date_of_birth', sa.String(20),   nullable=True),
        sa.Column('sex',           sa.String(10),   nullable=True),
        sa.Column('weight_kg',     sa.Float(),      nullable=True),
        sa.Column('height_cm',     sa.Float(),      nullable=True),
        sa.Column('diagnosis',     sa.String(500),  nullable=True),
        sa.Column('ward',          sa.String(100),  nullable=True),
        sa.Column('clinician_id',  sa.Integer(),    nullable=False),
        sa.Column('created_at',    sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at',    sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['clinician_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_patients_mrn', 'patients', ['mrn'], unique=True)
    op.create_index('ix_patients_id',  'patients', ['id'],  unique=False)

    op.create_table(
        'calculation_records',
        sa.Column('id',                sa.Integer(),    nullable=False),
        sa.Column('patient_id',        sa.Integer(),    nullable=False),
        sa.Column('calc_type',         sa.String(100),  nullable=False),
        sa.Column('calc_label',        sa.String(255),  nullable=True),
        sa.Column('inputs',            sa.JSON(),       nullable=False),
        sa.Column('result_value',      sa.Float(),      nullable=False),
        sa.Column('result_unit',       sa.String(100),  nullable=True),
        sa.Column('result_category',   sa.String(255),  nullable=True),
        sa.Column('is_abnormal',       sa.Boolean(),    nullable=True, server_default='false'),
        sa.Column('ai_interpretation', sa.Text(),       nullable=True),
        sa.Column('risk_flags',        sa.JSON(),       nullable=True),
        sa.Column('created_by',        sa.Integer(),    nullable=True),
        sa.Column('created_at',        sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['patient_id'],  ['patients.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by'],  ['users.id'],    ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_calculation_records_id', 'calculation_records', ['id'], unique=False)


def downgrade() -> None:
    op.drop_table('calculation_records')
    op.drop_table('patients')
    op.drop_table('users')
