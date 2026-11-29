from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt
from app.routes.auth import role_required
from app.models import db, Section, SectionHighlight

highlights_bp = Blueprint('highlights', __name__)


@highlights_bp.route('', methods=['POST'])
@role_required(['student'])
def create_highlight():
    """
    Save a highlighted text snippet from a lesson section
    ---
    tags:
      - Highlights
    security:
      - Bearer: []
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          required: [section_id, highlighted_text]
          properties:
            section_id:
              type: integer
              example: 1
            highlighted_text:
              type: string
              example: "میانگین نمونه برابر است با مجموع مشاهدات تقسیم بر تعداد آن‌ها"
    responses:
      201:
        description: Highlight saved successfully
      400:
        description: Bad request (missing fields or section doesn't exist)
    """
    try:
        data = request.get_json()
        if not data or not data.get('section_id') or not data.get('highlighted_text'):
            return jsonify({'error': 'section_id and highlighted_text are required'}), 400

        section_id = data['section_id']
        section = Section.query.get(section_id)
        if not section:
            return jsonify({'error': f'Section with ID {section_id} not found'}), 404

        highlighted_text = str(data['highlighted_text']).strip()
        if not highlighted_text:
            return jsonify({'error': 'highlighted_text cannot be empty'}), 400

        user_id = get_jwt().get('user_id')

        highlight = SectionHighlight(
            student_id=user_id,
            section_id=section_id,
            highlighted_text=highlighted_text[:4000],
        )
        db.session.add(highlight)
        db.session.commit()

        return jsonify({
            'message': 'Highlight saved successfully',
            'highlight': highlight.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@highlights_bp.route('/me', methods=['GET'])
@role_required(['student'])
def get_my_highlights():
    """
    List the current student's saved highlights, most recent first
    ---
    tags:
      - Highlights
    security:
      - Bearer: []
    responses:
      200:
        description: List of saved highlights
    """
    user_id = get_jwt().get('user_id')

    highlights = (
        SectionHighlight.query
        .filter_by(student_id=user_id)
        .order_by(SectionHighlight.created_at.desc())
        .all()
    )

    return jsonify([h.to_dict() for h in highlights]), 200


@highlights_bp.route('/<int:highlight_id>', methods=['DELETE'])
@role_required(['student'])
def delete_highlight(highlight_id):
    """
    Remove one of the current student's saved highlights
    ---
    tags:
      - Highlights
    security:
      - Bearer: []
    parameters:
      - name: highlight_id
        in: path
        type: integer
        required: true
    responses:
      200:
        description: Highlight deleted successfully
      403:
        description: This highlight belongs to another student
      404:
        description: Highlight not found
    """
    highlight = SectionHighlight.query.get_or_404(highlight_id)

    user_id = get_jwt().get('user_id')
    if highlight.student_id != user_id:
        return jsonify({'error': 'You can only delete your own highlights'}), 403

    db.session.delete(highlight)
    db.session.commit()

    return jsonify({'message': 'Highlight deleted successfully'}), 200
