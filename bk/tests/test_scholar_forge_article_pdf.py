"""Article styling for ScholarForge PDF export."""

from src.scholar_forge_pdf import _ScholarForgePDF, article_markdown_to_html

FIXTURE = """# Democracy and elections

**Author:** KB fill
**Citation style:** APA 7
**Keywords:** Political science

---

## Abstract

Democracy is government in which political power is vested in the people.

## Definition and scope

Democracy, as defined by Wikipedia (2026), is a form of government in which political power is vested in the people, typically through elections. This paper argues that democracy protects civil liberties. Scholars like Robert Dahl (1957) highlight elections (Lijphart, 2008).

Power follows the vote.

## References

Dahl, R. (1957). A preface to democratic theory.
"""


def test_article_html_sets_citations_and_references_apart():
    html = article_markdown_to_html(FIXTURE, "ArticleDisplay")
    assert "<h1>Democracy and elections</h1>" in html
    assert "KB fill" in html
    assert "Author:" not in html
    assert 'color="#5c5348" size="8.5">(2026)</font>' in html
    assert 'size="9">Dahl, R.' in html
    assert "<hr>" in html
    # The short claim, not the long definition, is the highlighted sentence.
    assert "<b>This paper argues that democracy protects civil liberties.</b>" in html


def test_pdf_export_writes_a_file(tmp_path):
    try:
        writer = _ScholarForgePDF()
    except RuntimeError as exc:
        if "font" not in str(exc).lower():
            raise
        return
    writer.write_markdown(FIXTURE)
    out = tmp_path / "article.pdf"
    writer.save(str(out))
    assert out.stat().st_size > 1000
