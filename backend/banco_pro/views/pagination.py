from django.core.paginator import Paginator
from django.http import JsonResponse


PAGE_SIZE = 100


def paginate(request, queryset):
    page = Paginator(queryset, PAGE_SIZE).get_page(request.GET.get('page', 1))
    return page


def paginated_response(page, results):
    return JsonResponse({
        'count': page.paginator.count,
        'page': page.number,
        'pages': page.paginator.num_pages,
        'next_page': page.next_page_number() if page.has_next() else None,
        'previous_page': page.previous_page_number() if page.has_previous() else None,
        'results': results,
    })
